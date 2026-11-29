"""Combines normalization, intent classification and entity extraction into a ParsedCommand."""
from typing import Optional

from app.models import ParsedCommand
from app.nlp import entities
from app.nlp.intent import predict_raw
from app.services.resolve import resolve_entity


def compute_missing(
    intent: str,
    item: Optional[str],
    qty: Optional[float],
    amount: Optional[float],
    customer: Optional[str],
    payment_mode: Optional[str],
    has_known_sell_price: bool,
) -> list[str]:
    missing: list[str] = []
    if intent == "add_sale":
        if not item:
            missing.append("item")
        if amount is None and not (qty and has_known_sell_price):
            missing.append("amount")
        if payment_mode == "udhaar" and not customer:
            missing.append("customer")
    elif intent == "add_expense":
        if amount is None:
            missing.append("amount")
    elif intent in ("add_stock", "set_stock_target"):
        if not item:
            missing.append("item")
        if qty is None:
            missing.append("qty")
    elif intent in ("give_udhaar", "receive_udhaar"):
        if not customer:
            missing.append("customer")
        if amount is None:
            missing.append("amount")
    elif intent == "query_balance":
        if not customer:
            missing.append("customer")
    elif intent == "query_stock":
        if not item:
            missing.append("item")
    return missing


def parse_command(
    text: str,
    known_customers: list[str],
    known_products: list[dict],
    language: str = "hinglish",
    customer_aliases: Optional[dict[str, str]] = None,
    product_aliases: Optional[dict[str, str]] = None,
) -> ParsedCommand:
    intent, confidence, normalized = predict_raw(text)
    tokens = normalized.split(" ") if normalized else []

    qty, unit, qty_token_index = entities.extract_qty_unit(tokens, intent)
    amount = entities.extract_amount(tokens, exclude_index=qty_token_index)
    customer_raw = entities.extract_customer_raw(tokens, intent)
    payment_mode = entities.extract_payment_mode(normalized)
    category = entities.extract_category(normalized) if intent == "add_expense" else None

    ambiguous: dict[str, dict] = {}

    customer: Optional[str] = None
    if customer_raw:
        customer_title = customer_raw.title()
        res = resolve_entity(customer_title, known_customers, customer_aliases)
        if res.status == "known":
            customer = res.name
        elif res.status == "ambiguous":
            ambiguous["customer"] = {"raw": customer_title, "candidates": res.candidates}
        else:
            customer = customer_title

    item: Optional[str] = None
    product_match: Optional[dict] = None
    if intent in ("add_sale", "add_stock", "query_stock", "set_stock_target"):
        item_raw = entities.extract_item_raw(tokens, customer_raw)
        if item_raw:
            item_raw = entities.ENGLISH_ITEM_ALIASES.get(item_raw, item_raw)
            product_names = [p["name"] for p in known_products]
            res = resolve_entity(item_raw, product_names, product_aliases, auto_accept=80)
            if res.status == "known":
                item = res.name
                product_match = next(p for p in known_products if p["name"] == res.name)
                unit = unit or product_match.get("unit")
            elif res.status == "ambiguous":
                ambiguous["item"] = {"raw": item_raw, "candidates": res.candidates}
                item = item_raw
            else:
                item = item_raw

    has_known_sell_price = product_match is not None and product_match.get("sell_price") is not None
    missing = compute_missing(intent, item, qty, amount, customer, payment_mode, has_known_sell_price)
    for field_name in ("customer", "item"):
        if field_name in ambiguous and field_name not in missing:
            missing.append(field_name)
    # "Set X's stock to Y" only means something for a product already being
    # tracked - a name with no catalog match isn't "missing" in the generic
    # sense (it has text), but it can't be acted on, so ask rather than guess.
    if intent == "set_stock_target" and product_match is None and "item" not in missing:
        missing.append("item")

    unit_price = None
    if amount is not None and qty and qty > 0 and intent == "add_sale":
        unit_price = round(amount / qty, 2)

    return ParsedCommand(
        intent=intent,
        confidence=confidence,
        item=item,
        qty=qty,
        unit=unit,
        amount=amount,
        unit_price=unit_price,
        customer=customer,
        payment_mode=payment_mode,
        category=category,
        missing=missing,
        ambiguous=ambiguous or None,
        language=language,
    )
