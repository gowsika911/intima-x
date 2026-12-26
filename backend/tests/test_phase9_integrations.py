from datetime import datetime
from pathlib import Path
from unittest.mock import MagicMock

import httpx
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

from backend.app.channels import get_channel_registry
from backend.app.classifier import classify
from backend.app.config import Settings
from backend.app.db import Alert
from backend.app.main import create_app


def _make_client(
    tmp_path: Path,
    monkeypatch,
    *,
    data_encryption_key: str = "",
) -> tuple[TestClient, Settings]:
    monkeypatch.setenv("EMBEDDINGS_ENABLED", "false")
    settings = Settings(
        database_url=f"sqlite:///{(tmp_path / 'test.db').as_posix()}",
        jwt_secret_key="test-secret-key-at-least-32-chars-long!",
        ingestion_api_key="global-ingest-secret",
        embeddings_enabled=False,
        worker_interval_seconds=0,
        data_encryption_key=data_encryption_key,
    )
    app = create_app(
        database_url=settings.database_url,
        settings=settings,
        create_schema=True,
    )
    return TestClient(app), settings


def _signup(client: TestClient, email: str = "user@example.com") -> dict[str, str]:
    res = client.post(
        "/auth/register",
        json={"email": email, "password": "StrongPassword123!"},
    )
    assert res.status_code == 201, res.text
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_user_api_keys_and_scoped_ingest(tmp_path: Path, monkeypatch) -> None:
    client, _ = _make_client(tmp_path, monkeypatch)
    headers = _signup(client, "webhook@example.com")

    created = client.post(
        "/users/me/api-keys",
        json={"label": "Android Listener"},
        headers=headers,
    )
    assert created.status_code == 201, created.text
    body = created.json()
    raw_key = body["api_key"]
    assert raw_key.startswith("ix_")

    listed = client.get("/users/me/api-keys", headers=headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1
    assert "api_key" not in listed.json()[0]

    ingested = client.post(
        "/ingest",
        json={"source": "android-listener", "text": "Production server down immediately"},
        headers={"X-API-Key": raw_key},
    )
    assert ingested.status_code == 201, ingested.text
    assert ingested.json()["urgency"] == "critical"

    alerts = client.get("/alerts", headers=headers)
    assert alerts.status_code == 200
    assert len(alerts.json()) == 1
    assert alerts.json()[0]["source"] == "android-listener"

    revoked = client.delete(f"/users/me/api-keys/{body['id']}", headers=headers)
    assert revoked.status_code == 200

    rejected = client.post(
        "/ingest",
        json={"source": "android-listener", "text": "Should fail"},
        headers={"X-API-Key": raw_key},
    )
    assert rejected.status_code == 401


def test_user_custom_rules_crud_and_classification(tmp_path: Path, monkeypatch) -> None:
    client, _ = _make_client(tmp_path, monkeypatch)
    headers = _signup(client, "rules@example.com")

    created = client.post(
        "/users/me/rules",
        json={"keyword": "hostel gate", "urgency": "critical"},
        headers=headers,
    )
    assert created.status_code == 201, created.text
    rule_id = created.json()["id"]

    res = client.post(
        "/alerts",
        json={
            "source": "whatsapp",
            "text": "Hostel gate closes in 10 minutes",
            "received_at": datetime(2026, 5, 1, 14, 0).isoformat(),
        },
        headers=headers,
    )
    assert res.status_code == 201, res.text
    assert res.json()["urgency"] == "critical"
    assert res.json()["matched_rule"] == "user_rule:hostel gate"

    deleted = client.delete(f"/users/me/rules/{rule_id}", headers=headers)
    assert deleted.status_code == 200
    assert client.get("/users/me/rules", headers=headers).json() == []


def test_preferences_delivery_targets_and_fcm_twilio_adapters(
    tmp_path: Path, monkeypatch
) -> None:
    client, _ = _make_client(tmp_path, monkeypatch)
    headers = _signup(client, "devices@example.com")

    updated = client.put(
        "/users/me/preferences",
        json={
            "quiet_start": "22:00",
            "quiet_end": "07:00",
            "digest_enabled": True,
            "escalation_delay_seconds": 300,
            "phone_number": "+919876543210",
            "fcm_token": "fcm-device-token-abc123",
        },
        headers=headers,
    )
    assert updated.status_code == 200, updated.text
    assert updated.json()["phone_number"] == "+919876543210"
    assert updated.json()["fcm_token"] == "fcm-device-token-abc123"

    mock_post = MagicMock()
    mock_post.return_value.raise_for_status.return_value = None
    monkeypatch.setattr(httpx, "post", mock_post)

    cfg = Settings(
        fcm_server_key="fcm-key-123",
        twilio_account_sid="AC123",
        twilio_auth_token="tok123",
        twilio_from_number="+15550001111",
    )
    registry = get_channel_registry(cfg)
    assert registry["push"].mode == "fcm"
    assert registry["sms"].mode == "twilio"

    assert "fcm delivered" in registry["push"].send(
        "u1", "Server down", recipient="fcm-device-token-abc123"
    )
    assert "twilio sms delivered" in registry["sms"].send(
        "u1", "Server down", recipient="+919876543210"
    )
    assert mock_post.call_count == 2


def test_fernet_encryption_at_rest(tmp_path: Path, monkeypatch) -> None:
    key = Fernet.generate_key().decode("ascii")
    client, _ = _make_client(tmp_path, monkeypatch, data_encryption_key=key)
    headers = _signup(client, "crypto@example.com")

    res = client.post(
        "/alerts",
        json={
            "source": "app",
            "text": "OTP 991122 for bank transfer",
            "received_at": datetime(2026, 5, 1, 12, 0).isoformat(),
        },
        headers=headers,
    )
    assert res.status_code == 201
    alert_id = res.json()["id"]
    assert res.json()["text"] == "OTP 991122 for bank transfer"

    with client.app.state.db._session() as session:  # type: ignore[attr-defined]
        raw_row = session.get(Alert, alert_id)
        assert raw_row is not None
        assert raw_row.text.startswith("enc:v1:")
        assert "991122" not in raw_row.text


def test_feedback_semantic_override_without_ollama() -> None:
    result = classify(
        "Campus shuttle schedule updated for block C",
        feedback_examples=[
            {
                "text": "Campus shuttle schedule changed for block C",
                "corrected_urgency": "high",
                "similarity": 0.94,
            }
        ],
    )
    assert result.urgency == "high"
    assert result.matched_rule == "feedback_rag:0.940"
