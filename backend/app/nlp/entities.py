"""Rule-based extraction of amount, qty/unit, customer, item, payment mode, category."""
import re
from typing import Optional

from rapidfuzz import fuzz, process

UNIT_WORDS = {"kg", "g", "litre", "packet", "pcs", "dozen"}

NUMBER_RE = re.compile(r"^\d+(\.\d+)?$")

CUSTOMER_SKIP = {"customer", "grahak", "mujhe", "humein", "usko", "unko"}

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
}


def is_number(token: str) -> bool:
    return bool(NUMBER_RE.match(token))


QTY_FOLLOWER_EXCLUDE = {"rupaye", "ka", "ki", "ke", "for", "mein"}

ENGLISH_ITEM_ALIASES = {
    "eggs": "anda", "egg": "anda", "rice": "chawal", "sugar": "cheeni",
    "oil": "tel", "milk": "doodh", "wheat": "aata", "flour": "aata",
    "tea": "chai patti", "noodles": "maggi",
}


def extract_qty_unit(tokens: list[str]) -> tuple[Optional[float], Optional[str]]:
    for i, tok in enumerate(tokens):
        if is_number(tok) and i + 1 < len(tokens) and tokens[i + 1] in UNIT_WORDS:
            return float(tok), tokens[i + 1]
    # Fallback: "5 eggs" has no explicit unit word, but when a second number
    # elsewhere is the amount, a number directly before a content word is a
    # count of that item (unit resolved later from the matched product).
    number_positions = [i for i, t in enumerate(tokens) if is_number(t)]
    if len(number_positions) >= 2:
        for i in number_positions:
            if i + 1 >= len(tokens):
                continue
            nxt = tokens[i + 1]
            if nxt not in QTY_FOLLOWER_EXCLUDE and nxt not in UNIT_WORDS and not is_number(nxt):
                return float(tokens[i]), None
    return None, None


def extract_amount(tokens: list[str]) -> Optional[float]:
    number_positions = [i for i, t in enumerate(tokens) if is_number(t)]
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


def extract_customer_raw(tokens: list[str]) -> Optional[str]:
    for i, tok in enumerate(tokens):
        if tok in ("ko", "ne", "se") and i > 0:
            candidate = tokens[i - 1]
            if candidate not in CUSTOMER_SKIP and not is_number(candidate):
                return candidate
    for i, tok in enumerate(tokens):
        if tok in ("ka", "ki", "ke") and i > 0:
            window = tokens[i + 1 : i + 4]
            if any(w in ("udhaar", "baaki", "hisaab") for w in window):
                candidate = tokens[i - 1]
                if candidate not in CUSTOMER_SKIP and not is_number(candidate):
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


def fuzzy_match(name: str, candidates: list[str], threshold: int) -> Optional[str]:
    if not name or not candidates:
        return None
    result = process.extractOne(name, candidates, scorer=fuzz.WRatio)
    if result and result[1] >= threshold:
        return result[0]
    return None
