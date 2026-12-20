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

def test_rule_match_uses_word_boundaries(monkeypatch):
    monkeypatch.setattr(classifier, "_load_model", lambda: None)
    monkeypatch.setattr(classifier, "_ollama_classify", lambda text, examples=None: None)
    result = classifier.classify("The wireframe is ready")
    assert result.urgency == "normal"
    assert result.needs_ml is True


def test_ollama_is_used_after_rules_and_ml(monkeypatch):
    from app.config import Settings

    monkeypatch.setattr(classifier, "_load_model", lambda: None)
    monkeypatch.setattr(classifier, "get_settings", lambda: Settings(
        jwt_secret_key="test-secret-key-with-more-than-24-chars",
        ollama_model="test-model",
    ))

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {"response": '{"urgency":"high"}'}

    monkeypatch.setattr(classifier.httpx, "post", lambda *args, **kwargs: FakeResponse())
    result = classifier.classify("A message with no keyword rule")
    assert result.urgency == "high"
    assert result.matched_rule == "ollama"
    assert result.needs_ml is False


def test_feedback_retrieval_ranks_matching_examples():
    matches = classifier._relevant_feedback("payment deadline tomorrow", [
        {"text": "payment deadline tomorrow", "corrected_urgency": "high"},
        {"text": "weekly lunch menu", "corrected_urgency": "low"},
    ])
    assert len(matches) == 1
    assert matches[0]["corrected_urgency"] == "high"
