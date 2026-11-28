"""Train the intent classifier. Run as `python -m app.nlp.train`."""
import json
import sys
from pathlib import Path

import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.pipeline import FeatureUnion, Pipeline

from app.nlp.normalize import normalize

EXAMPLES_PATH = Path(__file__).with_name("examples.jsonl")
MODEL_PATH = Path(__file__).with_name("intent_model.joblib")
MIN_ACCURACY = 0.85


def load_examples() -> tuple[list[str], list[str]]:
    texts: list[str] = []
    labels: list[str] = []
    with EXAMPLES_PATH.open(encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            row = json.loads(line)
            texts.append(normalize(row["text"]))
            labels.append(row["intent"])
    return texts, labels


def build_pipeline() -> Pipeline:
    features = FeatureUnion([
        ("word", TfidfVectorizer(analyzer="word", ngram_range=(1, 2))),
        ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5))),
    ])
    clf = LogisticRegression(max_iter=2000, C=5, class_weight="balanced")
    return Pipeline([("features", features), ("clf", clf)])


def train() -> float:
    texts, labels = load_examples()
    pipeline = build_pipeline()
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    scores = cross_val_score(pipeline, texts, labels, cv=cv)
    accuracy = float(np.mean(scores))
    print(f"5-fold cross-validation accuracy: {accuracy:.4f}")
    pipeline.fit(texts, labels)
    joblib.dump(pipeline, MODEL_PATH)
    print(f"model saved to {MODEL_PATH}")
    return accuracy


def main() -> None:
    accuracy = train()
    if accuracy < MIN_ACCURACY:
        print(f"accuracy {accuracy:.4f} below required {MIN_ACCURACY}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
