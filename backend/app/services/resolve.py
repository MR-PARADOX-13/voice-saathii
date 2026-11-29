"""Confidence-tiered name resolution for customers/products.

A raw extracted name either matches an exact learned alias, is confident
enough to use as-is, is close enough to a known name that guessing would be
risky (so the caller must ask rather than silently pick one), or genuinely
looks new. This is the "never silently select an uncertain customer or
product" rule from the business-context spec, applied without any DB access
so it stays unit-testable - callers load `known_names`/`aliases` themselves.
"""
from dataclasses import dataclass, field
from typing import Optional

from rapidfuzz import fuzz, process

AUTO_ACCEPT = 85  # confident enough to use without asking (matches the prior fuzzy_match threshold)
ASK_FLOOR = 60    # below this, treat as genuinely unknown rather than a typo of something known


@dataclass
class Resolution:
    status: str  # "known" | "ambiguous" | "new"
    name: Optional[str] = None  # resolved canonical name, when status == "known"
    candidates: list[str] = field(default_factory=list)  # near-matches, when status == "ambiguous"


def resolve_entity(
    raw: Optional[str],
    known_names: list[str],
    aliases: Optional[dict[str, str]] = None,
    auto_accept: int = AUTO_ACCEPT,
    ask_floor: int = ASK_FLOOR,
) -> Resolution:
    if not raw:
        return Resolution(status="new")
    alias_hit = (aliases or {}).get(raw.lower())
    if alias_hit:
        return Resolution(status="known", name=alias_hit)
    if not known_names:
        return Resolution(status="new")
    result = process.extractOne(raw, known_names, scorer=fuzz.WRatio)
    if not result:
        return Resolution(status="new")
    matched_name, score, _ = result
    if score >= auto_accept:
        return Resolution(status="known", name=matched_name)
    if score >= ask_floor:
        top = process.extract(raw, known_names, scorer=fuzz.WRatio, limit=3)
        candidates = [name for name, s, _ in top if s >= ask_floor]
        return Resolution(status="ambiguous", candidates=candidates)
    return Resolution(status="new")


def learn_customer_alias(conn, shop_id: str, raw: str, resolved_name: str) -> None:
    """Called once a human confirms what an ambiguous raw name meant, so the
    same spelling/transliteration/honorific resolves without asking next
    time. A no-op if `resolved_name` turned out to be a brand-new customer
    (just-created name) rather than an existing one - nothing to alias to."""
    row = conn.execute(
        "select id from customers where shop_id = %s and lower(name) = lower(%s)",
        (shop_id, resolved_name),
    ).fetchone()
    if not row:
        return
    conn.execute(
        "insert into customer_aliases (shop_id, customer_id, alias) values (%s, %s, %s) "
        "on conflict (shop_id, lower(alias)) do nothing",
        (shop_id, row[0], raw),
    )


def learn_product_alias(conn, shop_id: str, raw: str, resolved_name: str) -> None:
    row = conn.execute(
        "select id from products where shop_id = %s and lower(name) = lower(%s)",
        (shop_id, resolved_name),
    ).fetchone()
    if not row:
        return
    conn.execute(
        "insert into product_aliases (shop_id, product_id, alias) values (%s, %s, %s) "
        "on conflict (shop_id, lower(alias)) do nothing",
        (shop_id, row[0], raw),
    )
