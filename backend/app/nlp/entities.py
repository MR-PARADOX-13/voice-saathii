"""Rule-based extraction of amount, qty/unit, customer, item, payment mode, category."""
import re
from typing import Optional

UNIT_WORDS = {"kg", "g", "litre", "packet", "pcs", "dozen"}

NUMBER_RE = re.compile(r"^\d+(\.\d+)?$")

CUSTOMER_SKIP = {"customer", "grahak", "mujhe", "humein", "usko", "unko", "me", "i", "credit", "udhaar", "the"}
HONORIFIC_SUFFIXES = {"ji", "bhai", "bhaiya", "sahab", "sahib", "madam", "sir"}

PAYMENT_UDHAAR_PHRASES = ["udhaar", "credit", "baad mein", "khaate mein", "khaate"]
PAYMENT_UPI_WORDS = {"upi", "gpay", "phonepe", "paytm", "online"}

EXPENSE_CATEGORY_KEYWORDS = [
    (("bijli", "light", "electricity"), "electricity"),
    (("kiraya", "rent"), "rent"),
    (("salary", "tankhwah", "pagaar"), "salary"),
    (("transport", "auto", "gaadi", "bhada"), "transport"),
    (("chai", "nashta"), "food"),
]

ITEM_STOPWORDS = {
    "ko", "ne", "se", "ka", "ki", "ke", "mein", "pe", "hai", "hain", "ab", "abhi",
    "becha", "bech", "bik", "bikri", "becho", "diya", "diye", "di", "liya", "liye",
    "kharida", "kharidi", "kharido", "kharch", "kharcha", "stock", "daalo", "daale",
    "daal", "aaye", "aaya", "aayi", "wapas", "mile", "mila", "udhaar", "credit",
    "cash", "upi", "gpay", "phonepe", "paytm", "online", "khaate", "baad", "for",
    "to", "from", "sold", "paid", "on", "is", "this", "that", "of", "bill",
    "bhara", "bharaya", "kiya", "hua", "hue", "hui", "mujhe", "humein", "maal",
    "naya", "nayi", "order", "customer", "grahak", "rupaye", "kitna", "kitni",
    "kitne", "batao", "bachi", "bacha", "bache", "dikhao", "check", "karo",
    "baaki", "hisaab", "aaj", "ka", "sale", "ki", "ke",
    "hona", "chahiye", "tak", "lao", "laao", "target",
    # English command verbs/fillers, so "sell 2 kg rice" leaves just "rice"
    "sell", "sells", "selling", "add", "added", "show", "items", "item", "left",
    "how", "much", "many", "in", "the", "my", "i", "please",
} | HONORIFIC_SUFFIXES


def is_number(token: str) -> bool:
    return bool(NUMBER_RE.match(token))


QTY_FOLLOWER_EXCLUDE = {"rupaye", "ka", "ki", "ke", "for", "mein"}

ENGLISH_ITEM_ALIASES = {
    "eggs": "anda", "egg": "anda", "rice": "chawal", "sugar": "cheeni",
    "oil": "tel", "milk": "doodh", "wheat": "aata", "flour": "aata",
    "tea": "chai patti", "noodles": "maggi",
}


# Intents where a bare count ("10 anda", "6 maggi" - no unit word, no second
# number) means quantity, not an amount of money. give_udhaar/receive_udhaar/
# add_expense never have a qty field, so a lone number there is always money
# and must keep going through extract_amount's single-number fallback.
QTY_BARE_COUNT_INTENTS = {"add_sale", "add_stock", "query_stock"}


def extract_qty_unit(
    tokens: list[str], intent: Optional[str] = None
) -> tuple[Optional[float], Optional[str], Optional[int]]:
    for i, tok in enumerate(tokens):
        if is_number(tok) and i + 1 < len(tokens) and tokens[i + 1] in UNIT_WORDS:
            return float(tok), tokens[i + 1], i
    number_positions = [i for i, t in enumerate(tokens) if is_number(t)]
    # Fallback: "5 eggs"/"10 anda" has no explicit unit word. A number
    # directly before a content word (not a currency/connective word) is a
    # count of that item, whether or not a second number (the price) is also
    # in the sentence - unit is resolved later from the matched product.
    if len(number_positions) >= 2 or intent in QTY_BARE_COUNT_INTENTS:
        for i in number_positions:
            if i + 1 >= len(tokens):
                continue
            nxt = tokens[i + 1]
            if nxt not in QTY_FOLLOWER_EXCLUDE and nxt not in UNIT_WORDS and not is_number(nxt):
                return float(tokens[i]), None, i
    return None, None, None


def extract_amount(tokens: list[str], exclude_index: Optional[int] = None) -> Optional[float]:
    number_positions = [i for i, t in enumerate(tokens) if is_number(t) and i != exclude_index]
    for i in number_positions:
        if i + 1 < len(tokens) and tokens[i + 1] == "rupaye":
            return float(tokens[i])
    for i in number_positions:
        if i + 1 < len(tokens) and tokens[i + 1] in ("ka", "ki", "ke", "for", "mein"):
            return float(tokens[i])
    if len(number_positions) == 1:
        i = number_positions[0]
        if not (i + 1 < len(tokens) and tokens[i + 1] in UNIT_WORDS):
            return float(tokens[i])
    return None


def _resolve_name_token(tokens: list[str], idx: int) -> Optional[str]:
    """idx is the token right next to a customer marker ("...ko", "...ka").
    When that token is an honorific suffix ("sharma ji ko"), the real name is
    one token further back, so step past the honorific to find it."""
    candidate = tokens[idx]
    if candidate in HONORIFIC_SUFFIXES and idx - 1 >= 0:
        candidate = tokens[idx - 1]
    if candidate in CUSTOMER_SKIP or is_number(candidate):
        return None
    return candidate


# English credit sentences put the name next to the verb, not before "ko"/"ne":
# "Ramesh paid 200", "give Ramesh 300 udhaar".
ENGLISH_PAYER_VERBS = {"paid", "returned"}
ENGLISH_GIVE_VERBS = {"give", "gave", "lend", "lent"}
CREDIT_INTENTS = {"give_udhaar", "receive_udhaar", "query_balance"}


def extract_customer_raw(tokens: list[str], intent: Optional[str] = None) -> Optional[str]:
    if intent in CREDIT_INTENTS:
        for i, tok in enumerate(tokens):
            if tok in ENGLISH_PAYER_VERBS and i > 0:
                candidate = _resolve_name_token(tokens, i - 1)
                if candidate:
                    return candidate
            if tok in ENGLISH_GIVE_VERBS and i + 1 < len(tokens):
                candidate = tokens[i + 1]
                if candidate not in CUSTOMER_SKIP and not is_number(candidate):
                    return candidate
    for i, tok in enumerate(tokens):
        if tok in ("ko", "ne", "se") and i > 0:
            candidate = _resolve_name_token(tokens, i - 1)
            if candidate:
                return candidate
    for i, tok in enumerate(tokens):
        if tok in ("ka", "ki", "ke") and i > 0:
            window = tokens[i + 1 : i + 4]
            if any(w in ("udhaar", "baaki", "hisaab") for w in window):
                candidate = _resolve_name_token(tokens, i - 1)
                if candidate:
                    return candidate
    for i, tok in enumerate(tokens):
        if tok in ("to", "from") and i + 1 < len(tokens):
            candidate = tokens[i + 1]
            if candidate not in CUSTOMER_SKIP and not is_number(candidate):
                return candidate
    return None


def extract_payment_mode(text: str) -> str:
    for phrase in PAYMENT_UDHAAR_PHRASES:
        if phrase in text:
            return "udhaar"
    tokens = set(text.split(" "))
    if tokens & PAYMENT_UPI_WORDS:
        return "upi"
    return "cash"


def extract_category(text: str) -> str:
    for keywords, category in EXPENSE_CATEGORY_KEYWORDS:
        for kw in keywords:
            if kw in text:
                return category
    return "other"


def extract_item_raw(tokens: list[str], customer_raw: Optional[str]) -> Optional[str]:
    leftover = []
    for tok in tokens:
        if is_number(tok):
            continue
        if tok in UNIT_WORDS:
            continue
        if tok == customer_raw:
            continue
        if tok in ITEM_STOPWORDS:
            continue
        leftover.append(tok)
    if not leftover:
        return None
    return " ".join(leftover)
