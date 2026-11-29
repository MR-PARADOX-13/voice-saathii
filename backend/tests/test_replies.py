"""Reply formatting: qty without trailing .0, item name capitalized."""
from app.models import ParsedCommand
from app.services.replies import build_reply, format_qty


def test_format_qty_drops_trailing_zero():
    assert format_qty(2.0) == "2"
    assert format_qty(10.0) == "10"


def test_format_qty_keeps_fraction():
    assert format_qty(1.5) == "1.5"


def _parsed(**kwargs) -> ParsedCommand:
    base = dict(intent="add_sale", confidence=0.9, language="hinglish")
    base.update(kwargs)
    return ParsedCommand(**base)


def test_sale_reply_qty_and_capitalization():
    parsed = _parsed(item="cheeni", qty=2.0, unit="kg", amount=90)
    reply = build_reply("add_sale", "saved", parsed, {})
    assert reply.startswith("Cheeni 2 kg")
    assert ".0" not in reply


def test_sale_reply_keeps_fractional_qty():
    parsed = _parsed(item="tel", qty=1.5, unit="litre", amount=225)
    reply = build_reply("add_sale", "saved", parsed, {})
    assert reply.startswith("Tel 1.5 litre")


def test_sale_reply_falls_back_to_executor_total_when_amount_unstated():
    # "6 maggi becha" has no stated price - the executor derives the total
    # from the product's sell_price and must pass it through for the reply.
    parsed = _parsed(item="maggi", qty=6.0, unit="packet", amount=None)
    reply = build_reply("add_sale", "saved", parsed, {"total": 84.0})
    assert "₹84" in reply


def test_stock_reply_capitalization():
    parsed = _parsed(intent="add_stock", item="maggi", qty=10.0, unit="packet")
    reply = build_reply("add_stock", "saved", parsed, {})
    assert reply.startswith("Maggi 10 packet")


def test_query_stock_reply_capitalization():
    parsed = _parsed(intent="query_stock", item="cheeni")
    reply = build_reply("query_stock", "query", parsed, {"stock_qty": 3.0, "unit": "kg"})
    assert reply.startswith("Cheeni 3 kg")


def test_expense_reply_uses_hindi_category_and_hides_other():
    bijli = _parsed(intent="add_expense", category="electricity", amount=500)
    assert build_reply("add_expense", "saved", bijli) == "Bijli ka kharcha ₹500 likh diya."
    other = _parsed(intent="add_expense", category="other", amount=150)
    assert build_reply("add_expense", "saved", other) == "Kharcha ₹150 likh diya."
    english = _parsed(intent="add_expense", category="other", amount=150, language="en")
    assert build_reply("add_expense", "saved", english) == "Recorded expense of ₹150."
