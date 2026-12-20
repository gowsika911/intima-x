"""Rule-first urgency classification with an optional multilingual ML model."""
from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

CRITICAL_RULES = [
    "server down", "outage", "security breach", "data loss", "emergency",
    "fire", "critical", "urgent", "avasaram", "அவசரம்",
]
HIGH_RULES = [
    "exam", "hall ticket", "deadline", "due today", "last date",
    "payment due", "fee", "assignment", "bus route changed",
]
LOW_RULES = [
    "newsletter", "offer", "sale", "discount", "promotion", "webinar", "unsubscribe",
]
MODEL_PATH = Path(__file__).resolve().parents[1] / "models" / "urgency_classifier.joblib"
ML_CONFIDENCE_THRESHOLD = 0.55


@dataclass(frozen=True)
class Classification:
    urgency: str
    matched_rule: str | None
    needs_ml: bool


def _find_rule(text: str, rules: list[str]) -> str | None:
    for rule in rules:
        if re.search(rf"(?<!\\w){re.escape(rule)}(?!\\w)", text):
            return rule
    return None


@lru_cache(maxsize=1)
def _load_model() -> Any | None:
    """Load the trained model once; a missing/broken artifact is non-fatal."""
    if not MODEL_PATH.is_file():
        return None
    try:
        import joblib
        return joblib.load(MODEL_PATH)
    except Exception:
        logger.exception("Could not load urgency ML model; using rule fallback.")
        return None


def classify(text: str) -> Classification:
    lowered = text.lower()
    for urgency, rules in (
        ("critical", CRITICAL_RULES),
        ("high", HIGH_RULES),
        ("low", LOW_RULES),
    ):
        rule = _find_rule(lowered, rules)
        if rule:
            return Classification(urgency, rule, needs_ml=False)

    model = _load_model()
    if model is not None:
        try:
            probabilities = model.predict_proba([text])[0]
            index = int(probabilities.argmax())
            confidence = float(probabilities[index])
            if confidence >= ML_CONFIDENCE_THRESHOLD:
                urgency = str(model.classes_[index])
                return Classification(urgency, f"ml:{confidence:.3f}", needs_ml=False)
        except Exception:
            logger.exception("Urgency ML prediction failed; using rule fallback.")

    # Normal is the conservative fallback when no rule/model can classify it.
    return Classification("normal", None, needs_ml=True)
