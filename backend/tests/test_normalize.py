"""Unit tests for text normalization: number words, units, currency, Devanagari."""
from app.nlp.normalize import normalize


def test_number_words_basic():
    assert normalize("paanch sau rupaye") == "500 rupaye"
    assert normalize("do hazaar paanch sau") == "2500"
    assert normalize("dedh kilo") == "1.5 kg"
    assert normalize("saadhe teen sau") == "350"


def test_teen_numbers_full_coverage():
    assert normalize("terah") == "13"
    assert normalize("chaudah") == "14"
    assert normalize("solah") == "16"
    assert normalize("satrah") == "17"
    assert normalize("atharah") == "18"
    assert normalize("unnees") == "19"


def test_irregular_tens_and_compounds():
    assert normalize("pachpan rupaye") == "55 rupaye"
    assert normalize("baasath") == "62"
    assert normalize("teen sau pachpan") == "355"
    assert normalize("do sau chauranbe") == "294"


def test_do_ambiguity():
    assert normalize("mujhe do") == "mujhe do"
    assert normalize("do kilo cheeni") == "2 kg cheeni"
    assert normalize("do rupaye") == "2 rupaye"


def test_units_normalized():
    assert "kg" in normalize("2 kilo cheeni")
    assert "litre" in normalize("1 litre tel")
    assert "packet" in normalize("3 packets maggi")
    assert "pcs" in normalize("5 pieces anda")
    assert "dozen" in normalize("1 darjan anda")


def test_currency_tokens_unified():
    for text in ["500 rs", "500 rs.", "500 rupees", "500 rupaye", "500 rupay", "500 rupiya"]:
        assert normalize(text) == "500 rupaye"
    assert normalize("₹500 ki cheeni") == "rupaye 500 ki cheeni"


def test_devanagari_digits_and_words():
    assert normalize("५०० रुपये") == "500 rupaye"
    assert "udhaar" in normalize("उधार")
    assert "becha" in normalize("बेचा")
    assert "kg" in normalize("किलो")


def test_whitespace_and_case():
    assert normalize("  Cheeni   Becha  ") == "cheeni becha"


def test_standalone_l_only_converts_after_a_number():
    assert normalize("2 l doodh") == "2 litre doodh"
    assert normalize("l ka matlab kya hai") == "l ka matlab kya hai"
    assert normalize("cheeni l gaya") == "cheeni l gaya"
