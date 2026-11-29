"""Voice command pipeline: parse, decide, execute, confirm, undo, history."""
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from psycopg.types.json import Jsonb

from app.config import settings
from app.db import get_pool
from app.deps import CurrentShop, get_current_shop
from app.models import ParsedCommand, VoiceCommandIn, VoiceCommandOut, VoiceConfirmIn, VoiceLogOut
from app.nlp.parser import compute_missing, parse_command
from app.services import calculations
from app.services.executor import run_intent, undo as undo_created_ref
from app.services.replies import build_reply
from app.services.resolve import learn_customer_alias, learn_product_alias

router = APIRouter(prefix="/api/voice", tags=["voice"])

CONFIDENCE_FAIL = 0.55
CONFIDENCE_CONFIRM = 0.75


def _known_catalog(conn, shop_id: str) -> tuple[list[str], list[dict]]:
    customers = [r[0] for r in conn.execute(
        "select name from customers where shop_id = %s", (shop_id,)
    ).fetchall()]
    products = [
        {"name": r[0], "unit": r[1], "sell_price": float(r[2]) if r[2] is not None else None}
        for r in conn.execute(
            "select name, unit, sell_price from products where shop_id = %s", (shop_id,)
        ).fetchall()
    ]
    return customers, products


def _known_aliases(conn, shop_id: str) -> tuple[dict[str, str], dict[str, str]]:
    customer_aliases = {
        r[0].lower(): r[1] for r in conn.execute(
            "select a.alias, c.name from customer_aliases a join customers c on c.id = a.customer_id "
            "where a.shop_id = %s", (shop_id,),
        ).fetchall()
    }
    product_aliases = {
        r[0].lower(): r[1] for r in conn.execute(
            "select a.alias, p.name from product_aliases a join products p on p.id = a.product_id "
            "where a.shop_id = %s", (shop_id,),
        ).fetchall()
    }
    return customer_aliases, product_aliases


DUPLICATE_WINDOW_SECONDS = 5


def _recent_duplicate(conn, shop_id: str, raw_text: str) -> Optional[tuple]:
    """A 'saved' voice log for the exact same text in the last few seconds -
    almost certainly a double-tap or a network retry, not a second real sale."""
    return conn.execute(
        "select id, created_ref from voice_logs where shop_id = %s and status = 'saved' "
        "and raw_text = %s and created_at > now() - interval '1 second' * %s "
        "order by created_at desc limit 1",
        (shop_id, raw_text, DUPLICATE_WINDOW_SECONDS),
    ).fetchone()


def _insert_voice_log(conn, shop_id: str, raw_text: str, normalized: str, parsed: ParsedCommand,
                       status: str, created_ref: Optional[dict]) -> str:
    row = conn.execute(
        "insert into voice_logs (shop_id, raw_text, normalized_text, parsed_json, intent, confidence, "
        "status, created_ref) values (%s, %s, %s, %s, %s, %s, %s, %s) returning id",
        (shop_id, raw_text, normalized, Jsonb(parsed.model_dump()), parsed.intent, parsed.confidence,
         status, Jsonb(created_ref) if created_ref is not None else None),
    ).fetchone()
    return str(row[0])


def _run_query(conn, shop_id: str, parsed: ParsedCommand) -> dict[str, Any]:
    if parsed.intent == "query_summary":
        return calculations.dashboard_summary(conn, shop_id, calculations.today_ist())
    if parsed.intent == "query_balance":
        row = conn.execute(
            "select coalesce(sum(case when kind = 'given' then amount else -amount end), 0) "
            "from udhaar_entries u join customers c on c.id = u.customer_id "
            "where c.shop_id = %s and lower(c.name) = lower(%s)",
            (shop_id, parsed.customer or ""),
        ).fetchone()
        return {"customer": parsed.customer, "balance": max(float(row[0]), 0.0) if row else 0.0}
    if parsed.intent == "query_stock":
        row = conn.execute(
            "select stock_qty, unit from products where shop_id = %s and lower(name) = lower(%s)",
            (shop_id, parsed.item or ""),
        ).fetchone()
        if row:
            return {"item": parsed.item, "stock_qty": float(row[0]), "unit": row[1]}
        return {"item": parsed.item, "stock_qty": 0.0, "unit": ""}
    raise ValueError(f"not a query intent: {parsed.intent}")


@router.post("/command", response_model=VoiceCommandOut)
def voice_command(body: VoiceCommandIn, shop: CurrentShop = Depends(get_current_shop)) -> VoiceCommandOut:
    language = body.language or settings.default_language
    pool = get_pool()
    with pool.connection() as conn:
        customers, products = _known_catalog(conn, shop.shop_id)
        customer_aliases, product_aliases = _known_aliases(conn, shop.shop_id)
        parsed = parse_command(body.text, customers, products, language, customer_aliases, product_aliases)

        if body.dry_run:
            log_id = _insert_voice_log(conn, shop.shop_id, body.text, body.text, parsed, "query", None)
            return VoiceCommandOut(
                status="query", log_id=log_id, parsed=parsed, result=None,
                reply_text="Preview only, kuch save nahi hua.", speak=False,
            )

        if parsed.intent == "unknown" or parsed.confidence < CONFIDENCE_FAIL:
            log_id = _insert_voice_log(conn, shop.shop_id, body.text, body.text, parsed, "failed", None)
            reply = build_reply(parsed.intent, "failed", parsed)
            return VoiceCommandOut(status="failed", log_id=log_id, parsed=parsed, result=None,
                                    reply_text=reply, speak=True)

        if parsed.confidence < CONFIDENCE_CONFIRM or parsed.missing:
            log_id = _insert_voice_log(conn, shop.shop_id, body.text, body.text, parsed, "needs_confirmation", None)
            reply = build_reply(parsed.intent, "needs_confirmation", parsed)
            return VoiceCommandOut(status="needs_confirmation", log_id=log_id, parsed=parsed, result=None,
                                    reply_text=reply, speak=True)

        if parsed.intent.startswith("query_"):
            data = _run_query(conn, shop.shop_id, parsed)
            log_id = _insert_voice_log(conn, shop.shop_id, body.text, body.text, parsed, "query", None)
            reply = build_reply(parsed.intent, "query", parsed, data)
            return VoiceCommandOut(status="query", log_id=log_id, parsed=parsed, result=data,
                                    reply_text=reply, speak=True)

        dup = _recent_duplicate(conn, shop.shop_id, body.text)
        if dup:
            dup_log_id, created_ref = dup
            created_ref = dict(created_ref)
            warning = created_ref.pop("warning", None)
            reply = build_reply(parsed.intent, "saved", parsed, created_ref)
            return VoiceCommandOut(
                status="saved", log_id=str(dup_log_id), parsed=parsed,
                result={"table": created_ref["table"], "id": created_ref["ids"][0]},
                reply_text=reply, speak=True, warning=warning,
            )

        with conn.transaction():
            created_ref = run_intent(conn, shop.shop_id, parsed)
        warning = created_ref.pop("warning", None)
        log_id = _insert_voice_log(conn, shop.shop_id, body.text, body.text, parsed, "saved", created_ref)
        reply = build_reply(parsed.intent, "saved", parsed, created_ref)
        return VoiceCommandOut(
            status="saved", log_id=log_id, parsed=parsed,
            result={"table": created_ref["table"], "id": created_ref["ids"][0]},
            reply_text=reply, speak=True, warning=warning,
        )


@router.post("/confirm", response_model=VoiceCommandOut)
def voice_confirm(body: VoiceConfirmIn, shop: CurrentShop = Depends(get_current_shop)) -> VoiceCommandOut:
    pool = get_pool()
    with pool.connection() as conn:
        row = conn.execute(
            "select raw_text, parsed_json, status from voice_logs where id = %s and shop_id = %s",
            (body.log_id, shop.shop_id),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail={"error": "not_found", "message": "Voice log not found."})
        if row[2] != "needs_confirmation":
            raise HTTPException(
                status_code=409,
                detail={"error": "not_pending", "message": "This command is not awaiting confirmation."},
            )
        parsed_dict = dict(row[1] or {})
        if body.overrides:
            parsed_dict.update(body.overrides)
        parsed_dict["missing"] = []
        parsed = ParsedCommand(**parsed_dict)

        # A human just said what an ambiguous raw name actually resolves to -
        # learn it so the same spelling/honorific doesn't get asked about
        # again. Only when the override actually changed it to a different
        # name: if it's unchanged, the human meant the raw text literally
        # (e.g. a genuinely new customer), and there's nothing to alias.
        ambiguous = parsed.ambiguous or {}
        cust_raw = ambiguous.get("customer", {}).get("raw")
        if cust_raw and parsed.customer and parsed.customer != cust_raw:
            learn_customer_alias(conn, shop.shop_id, cust_raw, parsed.customer)
        item_raw = ambiguous.get("item", {}).get("raw")
        if item_raw and parsed.item and parsed.item != item_raw:
            learn_product_alias(conn, shop.shop_id, item_raw, parsed.item)

        product_match = None
        if parsed.item:
            product_match = next(
                (p for p in _known_catalog(conn, shop.shop_id)[1] if p["name"] == parsed.item), None
            )
        has_known_sell_price = product_match is not None and product_match.get("sell_price") is not None
        parsed.missing = compute_missing(
            parsed.intent, parsed.item, parsed.qty, parsed.amount, parsed.customer,
            parsed.payment_mode, has_known_sell_price,
        )
        if parsed.missing:
            reply = build_reply(parsed.intent, "needs_confirmation", parsed)
            return VoiceCommandOut(status="needs_confirmation", log_id=body.log_id, parsed=parsed,
                                    result=None, reply_text=reply, speak=True)

        if parsed.intent.startswith("query_"):
            data = _run_query(conn, shop.shop_id, parsed)
            conn.execute(
                "update voice_logs set status = 'query', parsed_json = %s where id = %s",
                (Jsonb(parsed.model_dump()), body.log_id),
            )
            reply = build_reply(parsed.intent, "query", parsed, data)
            return VoiceCommandOut(status="query", log_id=body.log_id, parsed=parsed, result=data,
                                    reply_text=reply, speak=True)

        with conn.transaction():
            created_ref = run_intent(conn, shop.shop_id, parsed)
        warning = created_ref.pop("warning", None)
        conn.execute(
            "update voice_logs set status = 'saved', parsed_json = %s, created_ref = %s where id = %s",
            (Jsonb(parsed.model_dump()), Jsonb(created_ref), body.log_id),
        )
        reply = build_reply(parsed.intent, "saved", parsed, created_ref)
        return VoiceCommandOut(
            status="saved", log_id=body.log_id, parsed=parsed,
            result={"table": created_ref["table"], "id": created_ref["ids"][0]},
            reply_text=reply, speak=True, warning=warning,
        )


@router.post("/undo")
def voice_undo(shop: CurrentShop = Depends(get_current_shop)) -> dict:
    pool = get_pool()
    with pool.connection() as conn:
        row = conn.execute(
            "select id, created_ref from voice_logs where shop_id = %s and status = 'saved' "
            "order by created_at desc limit 1",
            (shop.shop_id,),
        ).fetchone()
        if not row:
            raise HTTPException(
                status_code=404, detail={"error": "nothing_to_undo", "message": "No recent command to undo."}
            )
        log_id, created_ref = row
        with conn.transaction():
            undo_created_ref(conn, shop.shop_id, created_ref)
            conn.execute("update voice_logs set status = 'undone' where id = %s", (log_id,))
    return {"status": "undone", "log_id": str(log_id)}


@router.get("/history", response_model=list[VoiceLogOut])
def voice_history(limit: int = 20, shop: CurrentShop = Depends(get_current_shop)) -> list[VoiceLogOut]:
    with get_pool().connection() as conn:
        rows = conn.execute(
            "select id, raw_text, intent, confidence, status, created_at from voice_logs "
            "where shop_id = %s order by created_at desc limit %s",
            (shop.shop_id, limit),
        ).fetchall()
    return [
        VoiceLogOut(id=str(r[0]), raw_text=r[1], intent=r[2], confidence=r[3], status=r[4], created_at=r[5])
        for r in rows
    ]
