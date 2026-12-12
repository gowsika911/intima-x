"""Stage 1 classifier: keyword and pattern rules (English, Tamil, Tanglish)."""
import re
from dataclasses import dataclass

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


@dataclass(frozen=True)
class Classification:
    urgency: str            # critical | high | normal | low
    matched_rule: str | None
    needs_ml: bool          # True when no rule matched (handled by ML/LLM in later phases)


def _find_rule(text: str, rules: list[str]) -> str | None:
    for rule in rules:
        if re.search(rf"(?<!\w){re.escape(rule)}(?!\w)", text):
            return rule
    return None


def classify(text: str) -> Classification:
    lowered = text.lower()
    for urgency, rules in (("critical", CRITICAL_RULES), ("high", HIGH_RULES), ("low", LOW_RULES)):
        rule = _find_rule(lowered, rules)
        if rule:
            return Classification(urgency, rule, needs_ml=False)
    return Classification("normal", None, needs_ml=True)
