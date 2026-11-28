"""Combines normalization, intent classification and entity extraction into a ParsedCommand."""
from typing import Optional

from app.models import ParsedCommand
from app.nlp import entities
from app.nlp.intent import predict_raw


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
    elif intent == "add_stock":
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
) -> ParsedCommand:
    intent, confidence, normalized = predict_raw(text)
    tokens = normalized.split(" ") if normalized else []

    qty, unit = entities.extract_qty_unit(tokens)
    amount = entities.extract_amount(tokens)
    customer_raw = entities.extract_customer_raw(tokens)
    payment_mode = entities.extract_payment_mode(normalized)
    category = entities.extract_category(normalized) if intent == "add_expense" else None

    customer: Optional[str] = None
    if customer_raw:
        customer_names = [c for c in known_customers]
        matched = entities.fuzzy_match(customer_raw.title(), customer_names, threshold=85)
        customer = matched or customer_raw.title()

    item: Optional[str] = None
    product_match: Optional[dict] = None
    if intent in ("add_sale", "add_stock", "query_stock"):
        item_raw = entities.extract_item_raw(tokens, customer_raw)
        if item_raw:
            item_raw = entities.ENGLISH_ITEM_ALIASES.get(item_raw, item_raw)
            product_names = [p["name"] for p in known_products]
            matched_name = entities.fuzzy_match(item_raw, product_names, threshold=80)
            if matched_name:
                item = matched_name
                product_match = next(p for p in known_products if p["name"] == matched_name)
                unit = unit or product_match.get("unit")
            else:
                item = item_raw

    has_known_sell_price = product_match is not None and product_match.get("sell_price") is not None
    missing = compute_missing(intent, item, qty, amount, customer, payment_mode, has_known_sell_price)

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
        language=language,
    )
