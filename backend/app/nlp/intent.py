"""Loads the trained intent model and exposes predict()."""
import logging
from pathlib import Path

import joblib

from app.nlp.normalize import normalize

logger = logging.getLogger("voicesaathi.nlp")

MODEL_PATH = Path(__file__).with_name("intent_model.joblib")
_model = None


def load_model() -> None:
    global _model
    if MODEL_PATH.exists():
        _model = joblib.load(MODEL_PATH)
        return
    logger.warning("intent_model.joblib missing, training a fallback model now")
    from app.nlp.train import train  # local import to avoid a heavy import at module load time

    train()
    _model = joblib.load(MODEL_PATH)


def is_loaded() -> bool:
    return _model is not None


def predict(normalized_text: str) -> tuple[str, float]:
    """Predict (intent, confidence) for already-normalized text."""
    if _model is None:
        load_model()
    probs = _model.predict_proba([normalized_text])[0]
    classes = _model.classes_
    best_idx = int(probs.argmax())
    return str(classes[best_idx]), float(probs[best_idx])


def predict_raw(text: str) -> tuple[str, float, str]:
    """Normalize raw text then predict. Returns (intent, confidence, normalized_text)."""
    normalized = normalize(text)
    intent, confidence = predict(normalized)
    return intent, confidence, normalized
