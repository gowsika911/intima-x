from datetime import datetime

from app import classifier, embeddings, service
from app.config import Settings
from app.db import Database
from app.main import create_app
from fastapi.testclient import TestClient


def test_semantic_duplicate_detection_with_embeddings(monkeypatch, tmp_path):
    db = Database(f"sqlite:///{tmp_path / 'semantic.db'}", create_schema=True)

    def fake_embed(text: str, *, kind: str = "passage") -> list[float] | None:
        if "database" in text.lower() or "outage" in text.lower():
            return [0.9, 0.4, 0.1]
        return [0.1, 0.1, 0.98]

    monkeypatch.setattr(service, "embed_text", fake_embed)
    first = service.process_alert(
        db,
        "u1",
        "monitoring",
        "Primary database node is unreachable",
        datetime(2026, 12, 25, 10, 0),
    )
    second = service.process_alert(
        db, "u1", "monitoring", "Core outage on primary host", datetime(2026, 12, 25, 10, 5)
    )
    assert first["status"] == "delivered"
    assert second["status"] == "suppressed"
    assert second["duplicate_of"] == first["id"]
    assert second["dedupe_kind"] == "semantic"


def test_embedding_rag_ranks_feedback_and_survives_unavailable_model(monkeypatch, tmp_path):
    settings = Settings(
        jwt_secret_key="test-secret-key-with-more-than-24-chars",
        database_url=f"sqlite:///{tmp_path / 'rag.db'}",
    )
    client = TestClient(
        create_app(settings=settings, database_url=settings.database_url, create_schema=True)
    )
    reg = client.post(
        "/auth/register",
        json={"email": "rag@example.com", "password": "StrongPass123!"},
    ).json()
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    def fake_embed(text: str, *, kind: str = "passage") -> list[float] | None:
        if "library" in text.lower():
            return [0.95, 0.05, 0.0]
        return [0.05, 0.95, 0.0]

    monkeypatch.setattr(service, "embed_text", fake_embed)
    monkeypatch.setattr("app.main.embed_text", fake_embed)

    created = client.post(
        "/alerts",
        headers=headers,
        json={"text": "Library reading room schedule updated"},
    )
    assert created.status_code == 201
    alert_id = created.json()["id"]

    fb = client.post(
        f"/alerts/{alert_id}/feedback",
        headers=headers,
        json={"corrected_urgency": "low", "comment": "Routine campus update"},
    )
    assert fb.status_code == 201

    alerts = client.get("/alerts", headers=headers).json()
    assert alerts[0]["latest_feedback"]["corrected_urgency"] == "low"
    assert alerts[0]["latest_feedback"]["comment"] == "Routine campus update"

    ranked = classifier._relevant_feedback(
        "Campus study hall timings",
        [
            {
                "text": "Payment gateway timeout",
                "corrected_urgency": "high",
                "embedding": [0.0, 1.0, 0.0],
            },
            {
                "text": "Library reading room",
                "corrected_urgency": "low",
                "embedding": [1.0, 0.0, 0.0],
            },
        ],
        query_embedding=[0.95, 0.05, 0.0],
    )
    assert ranked[0]["corrected_urgency"] == "low"

    # When embeddings and Ollama are unavailable, delivery must never stop.
    monkeypatch.setattr(embeddings, "_load_sentence_transformer", lambda _name: None)
    monkeypatch.setattr(service, "embed_text", lambda _text, *, kind="passage": None)
    monkeypatch.setattr(classifier, "_ollama_classify", lambda *_args, **_kwargs: None)
    fallback_alert = client.post(
        "/alerts",
        headers=headers,
        json={
            "text": "Campus gate 2 maintenance notice",
            "received_at": "2026-05-01T14:00:00",
        },
    )
    assert fallback_alert.status_code == 201
    assert fallback_alert.json()["status"] == "delivered"
