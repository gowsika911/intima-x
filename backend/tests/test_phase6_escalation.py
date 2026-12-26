from datetime import datetime, timedelta

from app import channels, service
from app.config import Settings
from app.db import Database
from app.main import create_app
from fastapi.testclient import TestClient


def test_channel_adapters_default_simulated_and_switch_when_configured(monkeypatch):
    default_desc = channels.describe_channels(Settings())
    assert all(item["simulated"] is True and item["mode"] == "simulated" for item in default_desc)

    called: list[str] = []

    class FakeResponse:
        def raise_for_status(self) -> None:
            return None

    def fake_post(url: str, json: dict, timeout: float):
        called.append(url)
        return FakeResponse()

    class FakeSmtp:
        def __init__(self, host: str, port: int, timeout: float) -> None:
            called.append(f"smtp://{host}:{port}")

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def starttls(self) -> None:
            called.append("starttls")

        def send_message(self, _msg) -> None:
            called.append("send_message")

    monkeypatch.setattr(channels.httpx, "post", fake_post)
    monkeypatch.setattr(channels.smtplib, "SMTP", FakeSmtp)

    configured = Settings(
        webpush_endpoint="https://push.example.test/hook",
        telegram_bot_token="123:abc",
        telegram_chat_id="999",
        smtp_host="smtp.example.test",
    )
    registry = channels.get_channel_registry(configured)
    assert registry["push"].mode == "webpush" and not registry["push"].is_simulated
    assert registry["sms"].mode == "telegram" and not registry["sms"].is_simulated
    assert registry["email"].mode == "smtp" and not registry["email"].is_simulated

    registry["push"].send("u1", "Push test")
    registry["sms"].send("u1", "Telegram test")
    registry["email"].send("u1", "Email test", recipient="user@example.com")
    assert "https://push.example.test/hook" in called
    assert "https://api.telegram.org/bot123:abc/sendMessage" in called
    assert "send_message" in called


def test_escalation_timers_stop_on_acknowledgement(tmp_path):
    db = Database(f"sqlite:///{tmp_path / 'esc.db'}", create_schema=True)
    db.set_preferences(
        "u1",
        quiet_start="22:00",
        quiet_end="07:00",
        digest_enabled=True,
        escalation_delay_seconds=60,
    )
    t0 = datetime(2026, 12, 25, 10, 0)
    alert = service.process_alert(db, "u1", "monitoring", "Server down in prod", t0)
    assert alert["delivered_via"] == "push"
    assert alert["escalation_step"] == 0
    assert alert["next_escalation_at"] is not None

    # Before timer expires: no escalation
    assert service.run_escalations(db, t0 + timedelta(seconds=30)) == []

    # After 60s: escalates push -> sms
    step1 = service.run_escalations(db, t0 + timedelta(seconds=61))
    assert len(step1) == 1
    assert step1[0]["delivered_via"] == "sms"
    assert step1[0]["escalation_step"] == 1

    # Acknowledge stops escalation to email
    db.acknowledge_alert(alert["id"], "u1", t0 + timedelta(seconds=70))
    assert service.run_escalations(db, t0 + timedelta(seconds=200)) == []


def test_daily_digest_and_backoff_retry(tmp_path):
    settings = Settings(
        jwt_secret_key="test-secret-key-with-more-than-24-chars",
        database_url=f"sqlite:///{tmp_path / 'phase6.db'}",
        retry_base_seconds=30,
        max_retry_attempts=3,
        worker_interval_seconds=0,
    )
    app = create_app(settings=settings, database_url=settings.database_url, create_schema=True)
    client = TestClient(app)
    reg = client.post(
        "/auth/register",
        json={"email": "phase6@example.com", "password": "StrongPass123!"},
    ).json()
    headers = {"Authorization": f"Bearer {reg['access_token']}"}

    # Channels endpoint labels simulated adapters
    ch_resp = client.get("/channels", headers=headers)
    assert ch_resp.status_code == 200
    assert all(item["simulated"] is True for item in ch_resp.json())

    # Low-priority alert goes to daily digest queue
    low = client.post(
        "/alerts",
        headers=headers,
        json={
            "text": "Weekend sale: 50% discount",
            "received_at": datetime(2026, 12, 25, 11, 0).isoformat(),
        },
    )
    assert low.status_code == 201
    assert low.json()["status"] == "digest_pending"

    digest = client.post("/users/me/digest", headers=headers)
    assert digest.status_code == 200
    assert digest.json()["count"] == 1
    assert digest.json()["status"] == "digested"

    # Failed alert schedules exponential backoff retry
    t0 = datetime(2026, 12, 25, 11, 0)
    failed = client.post(
        "/alerts",
        headers=headers,
        json={
            "text": "Transient gateway error",
            "received_at": t0.isoformat(),
            "simulate_failures": ["push", "sms", "email"],
        },
    ).json()
    assert failed["status"] == "failed"

    # First backoff retry at +31s still fails and schedules +60s
    retried1 = client.post(
        "/workers/retry",
        headers=headers,
        params={"now": (t0 + timedelta(seconds=31)).isoformat()},
    ).json()
    assert len(retried1) == 1
    assert retried1[0]["retry_count"] == 1
    assert retried1[0]["status"] == "failed"

    # Not due yet at +45s
    assert (
        client.post(
            "/workers/retry",
            headers=headers,
            params={"now": (t0 + timedelta(seconds=45)).isoformat()},
        ).json()
        == []
    )
