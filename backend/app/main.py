import asyncio
import hashlib
import hmac
import secrets
from contextlib import asynccontextmanager, suppress
from datetime import datetime
from typing import Annotated
from uuid import uuid4

import jwt
from fastapi import Depends, FastAPI, Header, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from .channels import describe_channels
from .config import Settings, get_settings
from .db import Database
from .embeddings import embed_text
from .router import deliver
from .security import create_access_token, decode_access_token, hash_password, verify_password
from .service import process_alert, release_held, run_escalations, run_retries, send_daily_digest

bearer = HTTPBearer(auto_error=False)


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class AlertIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    source: str = Field(default="api", min_length=1, max_length=100)
    text: str = Field(min_length=1, max_length=10000)
    received_at: datetime | None = None
    simulate_failures: list[str] = Field(default_factory=list)


class LegacyAlertIn(AlertIn):
    user_id: str = Field(min_length=1)


class QuietHoursIn(BaseModel):
    quiet_start: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    quiet_end: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")


class PreferencesIn(QuietHoursIn):
    digest_enabled: bool = True
    escalation_delay_seconds: int = Field(default=300, ge=1, le=86400)
    phone_number: str | None = Field(default=None, max_length=32)
    fcm_token: str | None = Field(default=None, max_length=512)


class RuleIn(BaseModel):
    keyword: str = Field(min_length=2, max_length=100)
    urgency: str = Field(pattern="^(critical|high|normal|low)$")


class ApiKeyIn(BaseModel):
    label: str = Field(min_length=1, max_length=80)


class FeedbackIn(BaseModel):
    corrected_urgency: str = Field(pattern="^(critical|high|normal|low)$")
    comment: str | None = Field(default=None, max_length=500)


def create_app(db_path: str | None = None, *, settings: Settings | None = None,
               database_url: str | None = None, create_schema: bool = False) -> FastAPI:
    config = settings or get_settings()
    legacy = db_path is not None
    db = Database(
        db_path or database_url or config.database_url,
        create_schema=create_schema or legacy,
        encryption_key=config.data_encryption_key,
    )
    limiter = Limiter(key_func=get_remote_address)
    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        stop_event = asyncio.Event()
        task: asyncio.Task[None] | None = None
        if not legacy and config.worker_interval_seconds > 0:
            async def _worker_loop() -> None:
                while not stop_event.is_set():
                    with suppress(Exception):
                        now = datetime.now()
                        run_escalations(db, now, settings=config)
                        run_retries(db, now, settings=config)
                    with suppress(asyncio.TimeoutError):
                        await asyncio.wait_for(
                            stop_event.wait(), timeout=config.worker_interval_seconds
                        )

            task = asyncio.create_task(_worker_loop())
        try:
            yield
        finally:
            stop_event.set()
            if task is not None:
                await task

    app = FastAPI(title="Intima-X API", version="1.2.0", lifespan=lifespan)
    app.state.db = db
    app.state.limiter = limiter
    def _rate_limit_handler(request: Request, exc: Exception) -> Response:
        if isinstance(exc, RateLimitExceeded):
            return _rate_limit_exceeded_handler(request, exc)
        return JSONResponse({"detail": "Rate limit exceeded"}, status_code=429)

    app.add_exception_handler(RateLimitExceeded, _rate_limit_handler)
    app.add_middleware(
        CORSMiddleware, allow_origins=config.allowed_origins, allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-API-Key"],
    )

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    def current_user(
        credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    ) -> str:
        if legacy:
            return "test-user"
        if credentials is None:
            raise HTTPException(401, "Authentication required",
                                headers={"WWW-Authenticate": "Bearer"})
        try:
            user_id = decode_access_token(credentials.credentials, config)
        except jwt.InvalidTokenError:
            raise HTTPException(401, "Invalid or expired access token") from None
        user = db.find_user(user_id)
        if user is None or not user.is_active:
            raise HTTPException(401, "Inactive or unknown account")
        return user_id

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.get("/health/ready")
    def readiness():
        try:
            db.find_user(config.ingestion_user_id)
            return {"status": "ready", "database": "reachable"}
        except Exception:
            raise HTTPException(503, "Database is unavailable") from None

    @app.post("/auth/register", status_code=201)
    @limiter.limit("5/minute")
    def register(request: Request, payload: RegisterIn):
        user_id = str(uuid4())
        try:
            user = db.create_user(user_id, str(payload.email), hash_password(payload.password))
        except Exception as error:
            if "unique" in str(error).lower() or "duplicate" in str(error).lower():
                raise HTTPException(409, "An account with this email already exists") from None
            raise
        return {"access_token": create_access_token(user_id, config),
                "token_type": "bearer", "user": user}

    @app.post("/auth/login")
    @limiter.limit("10/minute")
    def login(request: Request, payload: LoginIn):
        user = db.find_user_by_email(str(payload.email))
        if (
            user is None
            or not user.is_active
            or not verify_password(payload.password, user.password_hash)
        ):
            raise HTTPException(401, "Incorrect email or password")
        return {"access_token": create_access_token(user.user_id, config),
                "token_type": "bearer", "user": db.user_dict(user)}

    @app.get("/auth/me")
    def me(user_id: str = Depends(current_user)):
        user = db.find_user(user_id)
        return db.user_dict(user) if user else {"user_id": user_id}

    if legacy:
        @app.post("/alerts", status_code=201)
        def legacy_create(payload: LegacyAlertIn):
            return process_alert(db, payload.user_id, payload.source, payload.text,
                                 payload.received_at or datetime.now(), payload.simulate_failures)
    else:
        @app.post("/alerts", status_code=201)
        def create_alert(payload: AlertIn, user_id: str = Depends(current_user)):
            return process_alert(db, user_id, payload.source, payload.text,
                                 payload.received_at or datetime.now(), payload.simulate_failures)

    @app.post("/ingest", status_code=201)
    @limiter.limit("60/minute")
    def ingest(request: Request, payload: AlertIn, x_api_key: str | None = Header(default=None)):
        if not x_api_key:
            raise HTTPException(401, "Invalid ingestion API key")
        if config.ingestion_api_key and hmac.compare_digest(
            x_api_key, config.ingestion_api_key
        ):
            target_user_id = config.ingestion_user_id
            if db.find_user(target_user_id) is None:
                db.create_user(target_user_id, f"{target_user_id}@service.invalid", "!")
        else:
            key_hash = hashlib.sha256(x_api_key.encode("utf-8")).hexdigest()
            matched_user = db.authenticate_api_key(key_hash, datetime.now())
            if matched_user is None:
                raise HTTPException(401, "Invalid ingestion API key")
            target_user_id = matched_user
        return process_alert(
            db,
            target_user_id,
            payload.source,
            payload.text,
            payload.received_at or datetime.now(),
            payload.simulate_failures,
            settings=config,
        )

    @app.get("/alerts")
    def list_alerts(
        urgency: str | None = Query(default=None, pattern="^(critical|high|normal|low)$"),
        status: str | None = Query(
            default=None,
            pattern="^(received|delivered|failed|held|suppressed|digest_pending|digested)$",
        ),
        limit: int = Query(default=100, ge=1, le=200),
        user_id: str = Depends(current_user),
    ):
        return db.list_alerts(user_id, urgency=urgency, status=status, limit=limit)

    @app.get("/deliveries")
    def list_deliveries(limit: int = Query(default=200, ge=1, le=500),
                        user_id: str = Depends(current_user)):
        return db.list_delivery_attempts(user_id, limit=limit)

    @app.get("/alerts/{alert_id}")
    def get_alert(alert_id: int, user_id: str = Depends(current_user)):
        alert = db.get_alert(alert_id, None if legacy else user_id)
        if alert is None:
            raise HTTPException(404, "Alert not found")
        return alert

    @app.get("/alerts/{alert_id}/attempts")
    def get_attempts(alert_id: int, user_id: str = Depends(current_user)):
        if not legacy and db.get_alert(alert_id, user_id) is None:
            raise HTTPException(404, "Alert not found")
        return db.attempts_for(alert_id, None if legacy else user_id)

    @app.post("/alerts/{alert_id}/acknowledge")
    def acknowledge(alert_id: int, user_id: str = Depends(current_user)):
        alert = db.get_alert(alert_id, None if legacy else user_id)
        if alert is None:
            raise HTTPException(404, "Alert not found")
        return db.acknowledge_alert(alert_id, alert["user_id"], datetime.now())

    @app.post("/alerts/{alert_id}/feedback", status_code=201)
    def feedback(alert_id: int, payload: FeedbackIn, user_id: str = Depends(current_user)):
        alert = db.get_alert(alert_id, None if legacy else user_id)
        if alert is None:
            raise HTTPException(404, "Alert not found")
        embedding = embed_text(alert["text"], kind="passage")
        result = db.add_feedback(
            alert_id, alert["user_id"], alert["urgency"], payload.corrected_urgency,
            payload.comment, datetime.now(), embedding=embedding,
        )
        return result

    @app.post("/alerts/{alert_id}/retry")
    def retry_delivery(alert_id: int, user_id: str = Depends(current_user)):
        alert = db.get_alert(alert_id, None if legacy else user_id)
        if alert is None:
            raise HTTPException(404, "Alert not found")
        if alert["status"] != "failed":
            raise HTTPException(409, "Only failed alerts can be retried")
        db.update_alert(alert_id, simulate_failures=[])
        refreshed = db.get_alert(alert_id, alert["user_id"])
        if refreshed is None:
            raise HTTPException(404, "Alert not found")
        status = deliver(db, refreshed, datetime.now())
        updated = db.get_alert(alert_id, refreshed["user_id"])
        if updated is None:
            raise HTTPException(404, "Alert not found")
        return updated | {"retry_result": status}

    @app.get("/channels")
    def list_channels(user_id: str = Depends(current_user)):
        return describe_channels(config)

    @app.put("/users/me/quiet-hours")
    def set_quiet_hours(payload: QuietHoursIn, user_id: str = Depends(current_user)):
        return db.set_quiet_hours(user_id, payload.quiet_start, payload.quiet_end)

    @app.put("/users/me/preferences")
    def set_preferences(payload: PreferencesIn, user_id: str = Depends(current_user)):
        return db.set_preferences(
            user_id,
            quiet_start=payload.quiet_start,
            quiet_end=payload.quiet_end,
            digest_enabled=payload.digest_enabled,
            escalation_delay_seconds=payload.escalation_delay_seconds,
            phone_number=payload.phone_number,
            fcm_token=payload.fcm_token,
        )

    @app.get("/users/me/rules")
    def list_rules(user_id: str = Depends(current_user)):
        return db.list_rules(user_id)

    @app.post("/users/me/rules", status_code=201)
    def create_rule(payload: RuleIn, user_id: str = Depends(current_user)):
        return db.create_rule(user_id, payload.keyword, payload.urgency, datetime.now())

    @app.delete("/users/me/rules/{rule_id}")
    def delete_rule(rule_id: int, user_id: str = Depends(current_user)):
        if not db.delete_rule(user_id, rule_id):
            raise HTTPException(404, "Rule not found")
        return {"deleted": True, "id": rule_id}

    @app.get("/users/me/api-keys")
    def list_api_keys(user_id: str = Depends(current_user)):
        return db.list_api_keys(user_id)

    @app.post("/users/me/api-keys", status_code=201)
    def create_api_key(payload: ApiKeyIn, user_id: str = Depends(current_user)):
        raw_key = f"ix_{secrets.token_urlsafe(24)}"
        key_hash = hashlib.sha256(raw_key.encode("utf-8")).hexdigest()
        record = db.create_api_key(
            user_id,
            payload.label.strip(),
            key_hash,
            raw_key[:10],
            datetime.now(),
        )
        return record | {"api_key": raw_key}

    @app.delete("/users/me/api-keys/{key_id}")
    def revoke_api_key(key_id: int, user_id: str = Depends(current_user)):
        if not db.revoke_api_key(user_id, key_id):
            raise HTTPException(404, "API key not found")
        return {"revoked": True, "id": key_id}

    @app.post("/users/me/release")
    def release_user_alerts(now: datetime | None = None, user_id: str = Depends(current_user)):
        return release_held(db, user_id, now or datetime.now(), settings=config)

    @app.post("/users/me/digest")
    def trigger_digest(now: datetime | None = None, user_id: str = Depends(current_user)):
        return send_daily_digest(db, user_id, now or datetime.now(), settings=config)

    @app.post("/workers/escalate")
    def trigger_escalations(now: datetime | None = None, user_id: str = Depends(current_user)):
        return run_escalations(db, now or datetime.now(), user_id=user_id, settings=config)

    @app.post("/workers/retry")
    def trigger_retries(now: datetime | None = None, user_id: str = Depends(current_user)):
        return run_retries(db, now or datetime.now(), user_id=user_id, settings=config)

    if legacy:
        @app.put("/users/{user_id}/quiet-hours")
        def legacy_quiet(user_id: str, payload: QuietHoursIn):
            return db.set_quiet_hours(user_id, payload.quiet_start, payload.quiet_end)

        @app.post("/users/{user_id}/release")
        def legacy_release(user_id: str, now: datetime | None = None):
            return release_held(db, user_id, now or datetime.now())

    @app.get("/metrics")
    def metrics(user_id: str = Depends(current_user)):
        return db.metrics(None if legacy else user_id)

    return app


app = create_app()
