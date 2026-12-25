from app.config import Settings
from app.main import create_app
from fastapi.testclient import TestClient


def make_client(tmp_path):
    cfg = Settings(
        jwt_secret_key="test-secret-key-with-more-than-24-chars",
        database_url=f"sqlite:///{tmp_path / 'auth.db'}",
        ingestion_api_key="test-ingest-key",
        ingestion_user_id="ingestion-owner",
    )
    return TestClient(create_app(settings=cfg, database_url=cfg.database_url, create_schema=True))


def test_register_login_profile(tmp_path):
    c = make_client(tmp_path)
    r = c.post(
        "/auth/register",
        json={"email": "person@example.com", "password": "StrongPass123!"},
    )
    assert r.status_code == 201
    token = r.json()["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    assert c.get("/auth/me", headers=h).status_code == 200
    assert (
        c.post(
            "/auth/login",
            json={"email": "person@example.com", "password": "StrongPass123!"},
        ).status_code
        == 200
    )
    assert (
        c.post(
            "/auth/login",
            json={"email": "person@example.com", "password": "wrong-password"},
        ).status_code
        == 401
    )


def test_duplicate_email(tmp_path):
    c = make_client(tmp_path)
    p = {"email": "same@example.com", "password": "StrongPass123!"}
    assert c.post("/auth/register", json=p).status_code == 201
    assert c.post("/auth/register", json=p).status_code == 409


def test_alerts_require_auth_and_are_scoped(tmp_path):
    c = make_client(tmp_path)
    a = c.post(
        "/auth/register",
        json={"email": "one@example.com", "password": "StrongPass123!"},
    ).json()
    b = c.post(
        "/auth/register",
        json={"email": "two@example.com", "password": "StrongPass123!"},
    ).json()
    ha = {"Authorization": f"Bearer {a['access_token']}"}
    hb = {"Authorization": f"Bearer {b['access_token']}"}
    assert c.post("/alerts", json={"text": "Server down"}).status_code == 401
    created = c.post("/alerts", headers=ha, json={"text": "Server down"})
    assert created.status_code == 201
    aid = created.json()["id"]
    assert c.get(f"/alerts/{aid}", headers=hb).status_code == 404
    assert c.get(f"/alerts/{aid}", headers=ha).status_code == 200


def test_ingest_key_validation(tmp_path):
    c = make_client(tmp_path)
    assert c.post("/ingest", json={"text": "Server down"}).status_code == 401
    assert (
        c.post(
            "/ingest",
            headers={"X-API-Key": "test-ingest-key"},
            json={"text": "Server down"},
        ).status_code
        == 201
    )
    assert (
        c.post(
            "/ingest",
            headers={"X-API-Key": "test-ingest-key"},
            json={"text": ""},
        ).status_code
        == 422
    )


def test_alert_history_is_authenticated_filtered_and_account_scoped(tmp_path):
 c=make_client(tmp_path)
 one=c.post('/auth/register',json={'email':'history-one@example.com','password':'StrongPass123!'}).json()
 two=c.post('/auth/register',json={'email':'history-two@example.com','password':'StrongPass123!'}).json()
 h1={'Authorization':f"Bearer {one['access_token']}"}
 h2={'Authorization':f"Bearer {two['access_token']}"}
 assert c.get('/alerts').status_code==401
 first=c.post('/alerts',headers=h1,json={'text':'Server down in production'}).json()
 c.post('/alerts',headers=h1,json={'text':'Weekly report is ready'})
 c.post('/alerts',headers=h2,json={'text':'Payment failed'})
 all_alerts=c.get('/alerts',headers=h1)
 assert all_alerts.status_code==200
 assert len(all_alerts.json())==2
 assert all(a['user_id']==one['user']['user_id'] for a in all_alerts.json())
 critical=c.get('/alerts',headers=h1,params={'urgency':'critical'})
 assert len(critical.json())==1 and critical.json()[0]['id']==first['id']
 assert c.get('/alerts',headers=h2).json()[0]['user_id']==two['user']['user_id']


def test_delivery_history_is_account_scoped(tmp_path):
 c=make_client(tmp_path)
 one=c.post('/auth/register',json={'email':'delivery-one@example.com','password':'StrongPass123!'}).json()
 two=c.post('/auth/register',json={'email':'delivery-two@example.com','password':'StrongPass123!'}).json()
 h1={'Authorization':f"Bearer {one['access_token']}"}
 h2={'Authorization':f"Bearer {two['access_token']}"}
 a=c.post('/alerts',headers=h1,json={'text':'Service outage in production'}).json()
 c.post('/alerts',headers=h2,json={'text':'Service outage in production'})
 history=c.get('/deliveries',headers=h1)
 assert history.status_code==200
 assert len(history.json())==1
 assert history.json()[0]['alert']['id']==a['id']
 assert c.get('/deliveries').status_code==401
