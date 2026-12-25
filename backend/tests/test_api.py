import pytest
from app.main import create_app
from fastapi.testclient import TestClient

DAY = "2026-12-12T14:00:00"
NIGHT = "2026-12-12T23:30:00"
MORNING = "2026-12-13T07:30:00"


@pytest.fixture()
def client(tmp_path):
    return TestClient(create_app(str(tmp_path / "test.db")))


def post(client, text, at=DAY, user="u1", **extra):
    return client.post("/alerts", json={"user_id": user, "text": text, "received_at": at, **extra})


def test_tc1_valid_alert_is_stored_and_delivered(client):
    response = post(client, "Library will open at 9")
    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "delivered" and body["delivered_via"] == "push"


def test_tc2_missing_text_is_rejected(client):
    assert client.post("/alerts", json={"user_id": "u1"}).status_code == 422


def test_tc3_server_down_is_critical(client):
    assert post(client, "Server down in production").json()["urgency"] == "critical"


def test_tc4_duplicate_is_suppressed(client):
    first = post(client, "Assignment due today at 5 PM").json()
    second = post(client, "assignment due today at 5 pm").json()
    assert second["status"] == "suppressed"
    assert second["duplicate_of"] == first["id"] and second["dedupe_kind"] == "exact"


def test_tc5_normal_alert_is_held_in_quiet_hours_but_critical_passes(client):
    assert post(client, "Library will open at 9", at=NIGHT).json()["status"] == "held"
    assert post(client, "Security breach detected", at=NIGHT).json()["status"] == "delivered"


def test_tc6_push_failure_falls_back_to_sms(client):
    body = post(client, "Exam hall ticket released", simulate_failures=["push"]).json()
    assert body["status"] == "delivered" and body["delivered_via"] == "sms"
    attempts = client.get(f"/alerts/{body['id']}/attempts").json()
    assert [(a["channel"], a["status"]) for a in attempts] == [
        ("push", "failed"),
        ("sms", "delivered"),
    ]


def test_all_channels_failing_marks_alert_failed(client):
    body = post(
        client, "Exam hall ticket released", simulate_failures=["push", "sms", "email"]
    ).json()
    assert body["status"] == "failed"


def test_tc7_held_alert_is_released_after_quiet_hours(client):
    held = post(client, "Library will open at 9", at=NIGHT).json()
    assert client.post("/users/u1/release", params={"now": NIGHT}).json() == []
    released = client.post("/users/u1/release", params={"now": MORNING}).json()
    assert [a["id"] for a in released] == [held["id"]] and released[0]["status"] == "delivered"


def test_metrics_report_noise_reduction(client):
    post(client, "Assignment due today at 5 PM")
    post(client, "Assignment due today at 5 PM")
    metrics = client.get("/metrics").json()
    assert metrics["total_alerts"] == 2 and metrics["noise_reduction_pct"] == 50.0


def test_unknown_alert_returns_404(client):
    assert client.get("/alerts/999").status_code == 404
