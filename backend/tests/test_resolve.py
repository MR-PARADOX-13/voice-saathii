"""Confidence-tiered name resolution: known/ambiguous/new, and the learned-alias shortcut."""
from app.services.resolve import resolve_entity

KNOWN = ["Ramesh", "Suresh", "Priya"]


def test_close_typo_auto_accepts():
    r = resolve_entity("Ramsh", KNOWN)
    assert r.status == "known"
    assert r.name == "Ramesh"


def test_weak_match_asks_instead_of_guessing():
    r = resolve_entity("Rakesh", KNOWN)
    assert r.status == "ambiguous"
    assert r.candidates == ["Ramesh"]


def test_unrelated_name_is_new():
    r = resolve_entity("Zubin", KNOWN)
    assert r.status == "new"


def test_alias_hit_short_circuits_fuzzy_matching():
    r = resolve_entity("sharma ji", KNOWN, aliases={"sharma ji": "Sharma"})
    assert r.status == "known"
    assert r.name == "Sharma"


def test_empty_raw_is_new():
    assert resolve_entity("", KNOWN).status == "new"
    assert resolve_entity(None, KNOWN).status == "new"
