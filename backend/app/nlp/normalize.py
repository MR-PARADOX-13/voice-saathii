"""Text normalization: case/whitespace, Devanagari, currency, units, number words."""
import re

DEVANAGARI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")

DEVANAGARI_WORDS = {
    "रुपये": "rupaye",
    "उधार": "udhaar",
    "बेचा": "becha",
    "किलो": "kilo",
}

CURRENCY_WORDS = ["rupees", "rupaye", "rupay", "rupiya"]

UNIT_MAP = {
    "kilogram": "kg", "kilo": "kg", "kg": "kg",
    "gram": "g", "gm": "g", "g": "g",
    "litre": "litre", "liter": "litre", "ltr": "litre",
    "packet": "packet", "pkt": "packet", "packets": "packet",
    "piece": "pcs", "pieces": "pcs", "pcs": "pcs", "nag": "pcs",
    "dozen": "dozen", "darjan": "dozen",
}
KNOWN_UNITS = set(UNIT_MAP.values())

# Hindi (Latin script) number words, 1-90, plus English one-ten.
UNIT_NUMBERS = {
    "ek": 1, "do": 2, "teen": 3, "char": 4, "chaar": 4, "paanch": 5, "panch": 5,
    "chhe": 6, "chah": 6, "saat": 7, "aath": 8, "nau": 9, "das": 10,
    "gyarah": 11, "barah": 12, "pandrah": 15,
    "bees": 20, "tees": 30, "chalis": 40, "pachas": 50, "pachaas": 50,
    "saath": 60, "sattar": 70, "assi": 80, "nabbe": 90,
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
}
FRACTION_NUMBERS = {"dedh": 1.5, "dhai": 2.5, "dhaai": 2.5}
SCALE_NUMBERS = {"sau": 100, "hazaar": 1000, "hazar": 1000, "lakh": 100000,
                  "hundred": 100, "thousand": 1000}
MODIFIERS = {"sava", "saadhe"}

NUMBER_TOKENS = set(UNIT_NUMBERS) | set(FRACTION_NUMBERS) | set(SCALE_NUMBERS) | MODIFIERS


def _format_number(value: float) -> str:
    if value == int(value):
        return str(int(value))
    return str(value)


def _parse_number_phrase(tokens: list[str]) -> float:
    total = 0.0
    current = 0.0
    modifier: str | None = None
    for tok in tokens:
        if tok in MODIFIERS:
            modifier = tok
            continue
        if tok in FRACTION_NUMBERS:
            current += FRACTION_NUMBERS[tok]
            continue
        if tok in UNIT_NUMBERS:
            current += UNIT_NUMBERS[tok]
            continue
        if tok in SCALE_NUMBERS:
            scale_val = SCALE_NUMBERS[tok]
            base = current if current > 0 else 1
            if modifier == "sava":
                total += base * scale_val * 1.25
            elif modifier == "saadhe":
                total += (base + 0.5) * scale_val
            else:
                total += base * scale_val
            modifier = None
            current = 0.0
    total += current
    return total


def _is_do_eligible(tokens: list[str], i: int) -> bool:
    """'do' only counts as the number 2 when a unit, rupaye, or another number follows."""
    if i + 1 >= len(tokens):
        return False
    nxt = tokens[i + 1]
    return nxt in NUMBER_TOKENS or nxt == "rupaye" or nxt in KNOWN_UNITS


def _convert_number_words(text: str) -> str:
    tokens = text.split(" ")
    out: list[str] = []
    i = 0
    n = len(tokens)
    while i < n:
        tok = tokens[i]
        eligible = tok in NUMBER_TOKENS and (tok != "do" or _is_do_eligible(tokens, i))
        if not eligible:
            out.append(tok)
            i += 1
            continue
        run = [tok]
        j = i + 1
        while j < n:
            cand = tokens[j]
            cand_eligible = cand in NUMBER_TOKENS and (cand != "do" or _is_do_eligible(tokens, j))
            if not cand_eligible:
                break
            run.append(cand)
            j += 1
        value = _parse_number_phrase(run)
        out.append(_format_number(value))
        i = j
    return " ".join(out)


DEVANAGARI_RANGE = "ऀ-ॿ"


def _replace_words(text: str, mapping: dict[str, str]) -> str:
    # Plain \b fails inside Devanagari: combining vowel signs aren't \w, so a
    # word ending in one has no \w/\W transition at its edge. Widen the
    # boundary definition to include the whole Devanagari block as "word".
    for word, repl in mapping.items():
        pat = rf"(?<![\w{DEVANAGARI_RANGE}]){re.escape(word)}(?![\w{DEVANAGARI_RANGE}])"
        text = re.sub(pat, repl, text)
    return text


def normalize(text: str) -> str:
    """Normalize spoken-command text to a canonical, lowercase ASCII-ish form."""
    s = text.strip().lower()
    s = re.sub(r"\s+", " ", s)
    s = s.translate(DEVANAGARI_DIGITS)
    s = _replace_words(s, DEVANAGARI_WORDS)
    s = s.replace("₹", " rupaye ")
    s = re.sub(r"\s+", " ", s).strip()
    s = _replace_words(s, {w: "rupaye" for w in CURRENCY_WORDS})
    s = re.sub(r"\brs\.?(?=\s|$)", "rupaye", s)
    s = _replace_words(s, UNIT_MAP)
    # "l" is too common a word to blanket-replace; only treat it as a unit
    # when a number sits right before it (e.g. "2 l").
    # shortcut: doesn't catch "do l" (word-form numbers before l); upgrade if that shows up in real commands.
    s = re.sub(r"\b(\d+(?:\.\d+)?)\s+l\b", r"\1 litre", s)
    s = _convert_number_words(s)
    s = re.sub(r"\s+", " ", s).strip()
    return s
