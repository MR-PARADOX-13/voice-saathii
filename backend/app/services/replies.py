"""Spoken-reply templates per intent/status, in hinglish, hi and en."""
from typing import Optional


def format_money(amount: Optional[float], language: str) -> str:
    if amount is None:
        return "0"
    value = int(round(amount))
    s = str(abs(value))
    if len(s) > 3:
        last3 = s[-3:]
        rest = s[:-3]
        parts = []
        while len(rest) > 2:
            parts.insert(0, rest[-2:])
            rest = rest[:-2]
        if rest:
            parts.insert(0, rest)
        s = ",".join(parts) + "," + last3
    sign = "-" if value < 0 else ""
    return f"{sign}₹{s}"


def format_qty(value: Optional[float]) -> str:
    if value is None:
        return "1"
    if value == int(value):
        return str(int(value))
    return str(value)


def _saved_sale(parsed, result, language: str) -> str:
    # parsed.amount is the amount stated in the command itself; when it was
    # left unsaid (a bare count like "6 maggi becha"), the executor derives
    # the real total from the product's sell_price - use that instead.
    total = parsed.amount if parsed.amount is not None else (result or {}).get("total")
    amount = format_money(total, language)
    qty = format_qty(parsed.qty)
    item = (parsed.item or "saamaan").capitalize()
    unit = parsed.unit or ""
    if language == "en":
        return f"Sold {qty} {unit} {item} for {amount}. Saved."
    if language == "hi":
        return f"{item} {qty} {unit}, {amount} ki bikri likh di."
    return f"{item} {qty} {unit}, {amount} ki bikri likh di."


HINGLISH_CATEGORY = {
    "electricity": "Bijli", "rent": "Kiraye", "salary": "Tankhwah",
    "transport": "Transport", "food": "Chai-nashte",
}


def _saved_expense(parsed, language: str) -> str:
    amount = format_money(parsed.amount, language)
    category = parsed.category if parsed.category and parsed.category != "other" else None
    if language == "en":
        return f"Recorded {category + ' ' if category else ''}expense of {amount}."
    if category in HINGLISH_CATEGORY:
        return f"{HINGLISH_CATEGORY[category]} ka kharcha {amount} likh diya."
    return f"Kharcha {amount} likh diya."


def _saved_stock(parsed, language: str) -> str:
    item = (parsed.item or "saamaan").capitalize()
    qty = format_qty(parsed.qty)
    unit = parsed.unit or ""
    if language == "en":
        return f"Added {qty} {unit} {item} to stock."
    return f"{item} {qty} {unit} stock mein add kar diya."


def _saved_stock_target(parsed, result: dict, language: str) -> str:
    item = (parsed.item or "saamaan").capitalize()
    unit = parsed.unit or ""
    target = format_qty(result.get("target", parsed.qty))
    delta = result.get("delta")
    if language == "en":
        base = f"{item} stock set to {target} {unit}."
        if delta:
            base += f" ({'added' if delta > 0 else 'removed'} {format_qty(abs(delta))} {unit})"
        return base
    base = f"{item} ka stock {target} {unit} kar diya."
    if delta:
        base += f" ({format_qty(abs(delta))} {unit} {'joda' if delta > 0 else 'ghataya'})"
    return base


def _saved_udhaar(parsed, language: str, given: bool) -> str:
    amount = format_money(parsed.amount, language)
    customer = parsed.customer or "customer"
    verb_hi = "udhaar diya" if given else "se wasool kiya"
    verb_en = "given on credit to" if given else "received from"
    if language == "en":
        return f"{amount} {verb_en} {customer}."
    return f"{customer} ko {amount} {verb_hi}." if given else f"{customer} {verb_hi} {amount}."


def _query_summary_reply(data: dict, language: str) -> str:
    sales = format_money(data.get("sales_total"), language)
    expenses = format_money(data.get("expenses_total"), language)
    profit = format_money(data.get("profit"), language)
    if language == "en":
        return f"Today's sales {sales}, expenses {expenses}, profit {profit}."
    return f"Aaj ki bikri {sales}, kharcha {expenses}, munafa {profit}."


def _query_balance_reply(customer: str, balance: float, language: str) -> str:
    amount = format_money(balance, language)
    if language == "en":
        return f"{customer} owes {amount}."
    return f"{customer} ka {amount} baaki hai."


def _query_stock_reply(item: str, qty: float, unit: str, language: str) -> str:
    item = (item or "").capitalize()
    qty = format_qty(qty)
    if language == "en":
        return f"{item}: {qty} {unit} left."
    return f"{item} {qty} {unit} bachi hai."


def build_reply(intent: str, status: str, parsed, data: Optional[dict] = None) -> str:
    language = parsed.language if parsed else "hinglish"
    data = data or {}
    if status == "failed":
        return "Samajh nahi aaya. Try: '2 kilo cheeni 90 rupaye mein becha' ya 'aaj kitna kamaya'."
    if status == "needs_confirmation":
        missing = parsed.missing if parsed else []
        ambiguous = (getattr(parsed, "ambiguous", None) or {}) if parsed else {}
        # A near-match to more than one known name is asked about by name,
        # never silently picked - this is the "did you mean X or Y?" case.
        if "customer" in missing and ambiguous.get("customer", {}).get("candidates"):
            return f"{' ya '.join(ambiguous['customer']['candidates'])}? Sahi naam batao."
        if "item" in missing and ambiguous.get("item", {}).get("candidates"):
            return f"{' ya '.join(ambiguous['item']['candidates'])}? Sahi item batao."
        if "amount" in missing:
            return "Kitne rupaye ka?"
        if "customer" in missing:
            return "Kiske naam par likhu?"
        if "qty" in missing:
            return "Kitni quantity?"
        if "item" in missing:
            return "Kaunsa item?"
        return "Thoda detail aur chahiye, confirm karo."

    if intent == "add_sale":
        return _saved_sale(parsed, data, language)
    if intent == "add_expense":
        return _saved_expense(parsed, language)
    if intent == "add_stock":
        return _saved_stock(parsed, language)
    if intent == "set_stock_target":
        return _saved_stock_target(parsed, data, language)
    if intent == "give_udhaar":
        return _saved_udhaar(parsed, language, given=True)
    if intent == "receive_udhaar":
        return _saved_udhaar(parsed, language, given=False)
    if intent == "query_summary":
        return _query_summary_reply(data, language)
    if intent == "query_balance":
        return _query_balance_reply(parsed.customer, data.get("balance", 0), language)
    if intent == "query_stock":
        return _query_stock_reply(parsed.item, data.get("stock_qty", 0), data.get("unit", ""), language)
    return "Theek hai."
