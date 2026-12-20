from app import classifier


def test_rule_classifier_keeps_critical_precedence():
    result = classifier.classify("Server down in production")
    assert result.urgency == "critical"
    assert result.matched_rule == "server down"
    assert result.needs_ml is False


def test_tamil_critical_rule_is_preserved():
    assert classifier.classify("அவசரம்: service down").urgency == "critical"


def test_tanglish_high_rule_is_preserved():
    assert classifier.classify("Assignment submit panna last date naalaiku").urgency == "high"


def test_low_rule_is_preserved():
    assert classifier.classify("Weekend sale and discount").urgency == "low"


def test_missing_model_falls_back_safely(monkeypatch):
    monkeypatch.setattr(classifier, "MODEL_PATH", classifier.Path("missing-model.joblib"))
    classifier._load_model.cache_clear()
    try:
        result = classifier.classify("Library will open at nine tomorrow")
        assert result.urgency == "normal"
        assert result.needs_ml is True
    finally:
        classifier._load_model.cache_clear()
