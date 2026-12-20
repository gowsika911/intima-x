from fastapi.testclient import TestClient
from app.config import Settings
from app.main import create_app

def make_client(tmp_path):
 cfg=Settings(jwt_secret_key='test-secret-key-with-more-than-24-chars',database_url=f"sqlite:///{tmp_path / 'auth.db'}",ingestion_api_key='test-ingest-key',ingestion_user_id='ingestion-owner')
 return TestClient(create_app(settings=cfg,database_url=cfg.database_url,create_schema=True))
def test_register_login_profile(tmp_path):
 c=make_client(tmp_path);r=c.post('/auth/register',json={'email':'person@example.com','password':'StrongPass123!'})
 assert r.status_code==201
 token=r.json()['access_token'];h={'Authorization':f'Bearer {token}'}
 assert c.get('/auth/me',headers=h).status_code==200
 assert c.post('/auth/login',json={'email':'person@example.com','password':'StrongPass123!'}).status_code==200
 assert c.post('/auth/login',json={'email':'person@example.com','password':'wrong-password'}).status_code==401
def test_duplicate_email(tmp_path):
 c=make_client(tmp_path);p={'email':'same@example.com','password':'StrongPass123!'}
 assert c.post('/auth/register',json=p).status_code==201
 assert c.post('/auth/register',json=p).status_code==409
def test_alerts_require_auth_and_are_scoped(tmp_path):
 c=make_client(tmp_path)
 a=c.post('/auth/register',json={'email':'one@example.com','password':'StrongPass123!'}).json()
 b=c.post('/auth/register',json={'email':'two@example.com','password':'StrongPass123!'}).json()
 ha={'Authorization':f"Bearer {a['access_token']}"};hb={'Authorization':f"Bearer {b['access_token']}"}
 assert c.post('/alerts',json={'text':'Server down'}).status_code==401
 created=c.post('/alerts',headers=ha,json={'text':'Server down'});assert created.status_code==201
 aid=created.json()['id'];assert c.get(f'/alerts/{aid}',headers=hb).status_code==404
 assert c.get(f'/alerts/{aid}',headers=ha).status_code==200
def test_ingest_key_validation(tmp_path):
 c=make_client(tmp_path)
 assert c.post('/ingest',json={'text':'Server down'}).status_code==401
 assert c.post('/ingest',headers={'X-API-Key':'test-ingest-key'},json={'text':'Server down'}).status_code==201
 assert c.post('/ingest',headers={'X-API-Key':'test-ingest-key'},json={'text':''}).status_code==422
