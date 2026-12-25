from app.config import Settings
from app.main import create_app
from fastapi.testclient import TestClient


def test_acknowledgement_feedback_and_retry_are_account_scoped(tmp_path):
    settings = Settings(
        jwt_secret_key="test-secret-key-with-more-than-24-chars",
        database_url=f"sqlite:///{tmp_path / 'actions.db'}",
    )
    app = create_app(settings=settings, database_url=settings.database_url, create_schema=True)
    client = TestClient(app)
    first = client.post("/auth/register", json={
        "email": "actions@example.com", "password": "StrongPass123!",
    }).json()
    other = client.post("/auth/register", json={
        "email": "other-actions@example.com", "password": "StrongPass123!",
    }).json()
    headers = {"Authorization": "Bearer " + first["access_token"]}
    other_headers = {"Authorization": "Bearer " + other["access_token"]}

    failed = client.post("/alerts", headers=headers, json={
        "text": "A transient test event", "received_at": "2026-12-20T12:00:00",
        "simulate_failures": ["push", "sms", "email"],
    })
    assert failed.status_code == 201
    alert_id = failed.json()["id"]
    assert failed.json()["status"] == "failed"

    assert client.post(f"/alerts/{alert_id}/acknowledge", headers=other_headers).status_code == 404
    acknowledged = client.post(f"/alerts/{alert_id}/acknowledge", headers=headers)
    assert acknowledged.status_code == 200
    assert acknowledged.json()["acknowledged_at"] is not None

    feedback = client.post(f"/alerts/{alert_id}/feedback", headers=headers, json={
        "corrected_urgency": "high", "comment": "This needs attention soon",
    })
    assert feedback.status_code == 201
    assert feedback.json()["corrected_urgency"] == "high"
    assert client.post(f"/alerts/{alert_id}/feedback", headers=other_headers, json={
        "corrected_urgency": "low",
    }).status_code == 404

    retried = client.post(f"/alerts/{alert_id}/retry", headers=headers)
    assert retried.status_code == 200
    assert retried.json()["status"] == "delivered"
    assert retried.json()["retry_result"] == "delivered"
