"""FastAPI app. Run: uvicorn app.main:app --reload"""
import os
from datetime import datetime

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from .db import Database
from .service import process_alert, release_held


class AlertIn(BaseModel):
    user_id: str = Field(min_length=1)
    source: str = Field(default="api", min_length=1)
    text: str = Field(min_length=1)
    received_at: datetime | None = None
    simulate_failures: list[str] = []


class QuietHoursIn(BaseModel):
    quiet_start: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    quiet_end: str = Field(pattern=r"^([01]\d|2[0-3]):[0-5]\d$")


def create_app(db_path: str | None = None) -> FastAPI:
    db = Database(db_path or os.getenv("DB_PATH", "alerts.db"))
    app = FastAPI(title="PS-071 Smart Notification & Priority Alert Routing")

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.post("/alerts", status_code=201)
    def create_alert(payload: AlertIn):
        now = payload.received_at or datetime.now()
        return process_alert(db, payload.user_id, payload.source, payload.text, now,
                             payload.simulate_failures)

    @app.get("/alerts/{alert_id}")
    def get_alert(alert_id: int):
        alert = db.get_alert(alert_id)
        if alert is None:
            raise HTTPException(status_code=404, detail="Alert not found")
        return alert

    @app.get("/alerts/{alert_id}/attempts")
    def get_attempts(alert_id: int):
        return db.attempts_for(alert_id)

    @app.put("/users/{user_id}/quiet-hours")
    def set_quiet_hours(user_id: str, payload: QuietHoursIn):
        return db.set_quiet_hours(user_id, payload.quiet_start, payload.quiet_end)

    @app.post("/users/{user_id}/release")
    def release(user_id: str, now: datetime | None = None):
        return release_held(db, user_id, now or datetime.now())

    @app.get("/metrics")
    def metrics():
        return db.metrics()

    return app


app = create_app()
