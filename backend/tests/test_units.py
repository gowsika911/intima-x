from datetime import datetime

from app.classifier import classify
from app.dedupe import find_duplicate, fingerprint
from app.quiet_hours import is_quiet


def test_critical_rule():
    result = classify("Server down in production")
    assert (result.urgency, result.matched_rule, result.needs_ml) == (
        "critical",
        "server down",
        False,
    )


def test_tanglish_critical_rule():
    assert classify("Avasaram: lab venue maaridichu").urgency == "critical"


def test_high_and_low_rules():
    assert classify("Exam hall ticket released").urgency == "high"
    assert classify("Weekend sale: 50% discount").urgency == "low"


def test_unmatched_alert_needs_ml(monkeypatch):
    from app import classifier
    monkeypatch.setattr(classifier, "MODEL_PATH", classifier.Path("missing-model.joblib"))
    classifier._load_model.cache_clear()
    result = classify("Library will open at 9 tomorrow")
    classifier._load_model.cache_clear()
    assert result.urgency == "normal" and result.needs_ml is True


def test_exact_and_near_duplicate():
    text = "Assignment due today at 5 PM"
    recent = [{"id": 1, "text": text, "fingerprint": fingerprint(text)}]
    exact = find_duplicate("assignment DUE today at 5 pm!", recent)
    assert exact is not None
    assert exact[:2] == (1, "exact")
    near = [{"id": 2, "text": "Reminder: Data Structures assignment is due today at 5 PM",
             "fingerprint": "x"}]
    near_match = find_duplicate("Reminder: Data Structures assignment due today 5 PM", near)
    assert near_match is not None
    assert near_match[:2] == (2, "near")


def test_different_alerts_are_not_duplicates():
    recent = [{"id": 1, "text": "Bus route changed for Sulur", "fingerprint": "x"}]
    assert find_duplicate("Exam timetable published", recent) is None


def test_quiet_hours_cross_midnight():
    assert is_quiet(datetime(2026, 12, 12, 23, 30), "22:00", "07:00")
    assert is_quiet(datetime(2026, 12, 12, 6, 59), "22:00", "07:00")
    assert not is_quiet(datetime(2026, 12, 12, 7, 0), "22:00", "07:00")
    assert not is_quiet(datetime(2026, 12, 12, 14, 0), "22:00", "07:00")
