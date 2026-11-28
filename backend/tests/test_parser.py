"""The 12 demo commands from the spec must parse to the right intent/fields."""
import pytest

from app.nlp.parser import parse_command

CUSTOMERS = ["Ramesh", "Suresh", "Priya"]
PRODUCTS = [
    {"name": "cheeni", "unit": "kg", "sell_price": 45.0},
    {"name": "aata", "unit": "kg", "sell_price": 38.0},
    {"name": "chawal", "unit": "kg", "sell_price": 55.0},
    {"name": "doodh", "unit": "packet", "sell_price": 26.0},
    {"name": "maggi", "unit": "packet", "sell_price": 14.0},
    {"name": "chai patti", "unit": "packet", "sell_price": 110.0},
    {"name": "anda", "unit": "pcs", "sell_price": 8.0},
    {"name": "tel", "unit": "litre", "sell_price": 150.0},
]


def parse(text: str):
    return parse_command(text, CUSTOMERS, PRODUCTS)


def test_demo_1_add_sale_cheeni():
    p = parse("2 kilo cheeni 90 rupaye mein becha")
    assert p.intent == "add_sale"
    assert p.item == "cheeni"
    assert p.qty == 2.0 and p.unit == "kg"
    assert p.amount == 90.0


def test_demo_2_give_udhaar():
    p = parse("Ramesh ko 500 rupaye udhaar diye")
    assert p.intent == "give_udhaar"
    assert p.customer == "Ramesh"
    assert p.amount == 500.0


def test_demo_3_receive_udhaar():
    p = parse("Ramesh ne 200 rupaye wapas diye")
    assert p.intent == "receive_udhaar"
    assert p.customer == "Ramesh"
    assert p.amount == 200.0


def test_demo_4_add_expense_electricity():
    p = parse("bijli ka bill 1200 rupaye bhara")
    assert p.intent == "add_expense"
    assert p.category == "electricity"
    assert p.amount == 1200.0


def test_demo_5_add_stock_maggi():
    p = parse("10 packet maggi stock mein aaye")
    assert p.intent == "add_stock"
    assert p.item == "maggi"
    assert p.qty == 10.0 and p.unit == "packet"


def test_demo_6_query_summary():
    p = parse("aaj kitna kamaya")
    assert p.intent == "query_summary"


def test_demo_7_query_balance():
    p = parse("Ramesh ka kitna baaki hai")
    assert p.intent == "query_balance"
    assert p.customer == "Ramesh"


def test_demo_8_query_stock():
    p = parse("cheeni kitni bachi hai")
    assert p.intent == "query_stock"
    assert p.item == "cheeni"


def test_demo_9_add_sale_udhaar_with_customer():
    p = parse("Suresh ko 3 kilo aata udhaar pe diya 120 rupaye")
    assert p.intent == "add_sale"
    assert p.item == "aata"
    assert p.qty == 3.0 and p.unit == "kg"
    assert p.amount == 120.0
    assert p.payment_mode == "udhaar"
    assert p.customer == "Suresh"


def test_demo_10_add_sale_english():
    p = parse("sold 5 eggs for 35 rupees")
    assert p.intent == "add_sale"
    assert p.item == "anda"
    assert p.qty == 5.0
    assert p.amount == 35.0


def test_demo_11_add_expense_rent():
    p = parse("dukaan ka kiraya paanch hazaar diya")
    assert p.intent == "add_expense"
    assert p.category == "rent"
    assert p.amount == 5000.0


def test_demo_12_receive_udhaar_dedh_sau():
    p = parse("Priya se dedh sau mile")
    assert p.intent == "receive_udhaar"
    assert p.customer == "Priya"
    assert p.amount == 150.0


@pytest.mark.parametrize("text", ["hello", "kya haal hai", "weather kaisa hai"])
def test_unknown_phrases(text):
    p = parse(text)
    assert p.intent == "unknown" or p.confidence < 0.55
