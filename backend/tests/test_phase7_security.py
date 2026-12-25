import pytest
from app.config import Settings
from app.main import create_app
from fastapi.testclient import TestClient


def test_production_rejects_default_or_weak_secret_and_wildcard_cors():
    with pytest.raises(ValueError, match="JWT_SECRET_KEY"):
        Settings(
            app_env="production",
            jwt_secret_key="development-only-change-this-secret",
            cors_origins="https://app.example.com",
        )

    with pytest.raises(ValueError, match="CORS_ORIGINS"):
        Settings(
            app_env="production",
            jwt_secret_key="a-very-strong-production-secret-32-chars",
            cors_origins="*",
        )


def test_cors_strips_wildcard_and_sets_security_headers(tmp_path):
    cfg = Settings(
        jwt_secret_key="a-very-strong-test-secret-with-32-chars",
        database_url=f"sqlite:///{tmp_path / 'sec.db'}",
        cors_origins="*,http://localhost:5173",
    )
    assert cfg.allowed_origins == ["http://localhost:5173"]

    client = TestClient(create_app(settings=cfg, database_url=cfg.database_url, create_schema=True))
    res = client.get("/health")
    assert res.status_code == 200
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["x-frame-options"] == "DENY"
    assert res.headers["referrer-policy"] == "strict-origin-when-cross-origin"
