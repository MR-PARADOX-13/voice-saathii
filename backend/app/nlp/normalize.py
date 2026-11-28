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

# Hindi (Latin script) number words, 1-99 (irregular, so each is its own
# entry - no formula generates them), plus English one-ten.
UNIT_NUMBERS = {
    "ek": 1, "do": 2, "teen": 3, "char": 4, "chaar": 4, "paanch": 5, "panch": 5,
    "chhe": 6, "chah": 6, "saat": 7, "aath": 8, "nau": 9, "das": 10,
    "gyarah": 11, "barah": 12, "terah": 13, "chaudah": 14, "pandrah": 15,
    "solah": 16, "satrah": 17, "atharah": 18, "unnees": 19,
    "bees": 20, "ikkis": 21, "baais": 22, "teis": 23, "chaubis": 24, "pachis": 25,
    "chhabbis": 26, "sattais": 27, "atthais": 28, "unatis": 29,
    "tees": 30, "ikattis": 31, "battis": 32, "tettis": 33, "chauntis": 34, "paintis": 35,
    "chhattis": 36, "saintis": 37, "adtis": 38, "untalis": 39,
    "chalis": 40, "iktalis": 41, "bayalis": 42, "taintalis": 43, "chawalis": 44, "paintalis": 45,
    "chhiyalis": 46, "saintalis": 47, "adtalis": 48, "unanchas": 49,
    "pachas": 50, "pachaas": 50, "ikyavan": 51, "bavan": 52, "trepan": 53, "chauvan": 54, "pachpan": 55,
    "chhappan": 56, "sattavan": 57, "atthavan": 58, "unsath": 59,
    "saath": 60, "iksath": 61, "baasath": 62, "tirsath": 63, "chausath": 64, "painsath": 65,
    "chhiyasath": 66, "sadsath": 67, "arsath": 68, "unahattar": 69,
    "sattar": 70, "ikahattar": 71, "bahattar": 72, "tihattar": 73, "chauhattar": 74, "pachhattar": 75,
    "chhihattar": 76, "sattahattar": 77, "athahattar": 78, "unaasi": 79,
    "assi": 80, "ikyasi": 81, "bayasi": 82, "tirasi": 83, "chaurasi": 84, "pachasi": 85,
    "chhiyasi": 86, "sattasi": 87, "atthasi": 88, "nawasi": 89,
    "nabbe": 90, "ikyanbe": 91, "banbe": 92, "tiranbe": 93, "chauranbe": 94, "pachanbe": 95,
    "chhiyanbe": 96, "sattanbe": 97, "anthanbe": 98, "ninyanbe": 99,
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
