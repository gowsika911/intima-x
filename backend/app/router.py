"""Delivery with fallback chain and per-channel escalation."""
from __future__ import annotations

from datetime import datetime

from .channels import ChannelError, get_channel_registry
from .config import CHANNEL_CHAIN, Settings
from .db import Database


def deliver(
    db: Database,
    alert: dict,
    now: datetime,
    *,
    settings: Settings | None = None,
    start_index: int = 0,
) -> str:
    raw_failures = alert["simulate_failures"]
    failing = set(raw_failures.split(",")) if raw_failures else set()
    registry = get_channel_registry(settings)
    user = db.get_user(alert["user_id"])
    recipient = user.get("email")

    for idx, channel_name in enumerate(CHANNEL_CHAIN[start_index:], start=start_index):
        adapter = registry[channel_name]
        try:
            adapter.send(
                alert["user_id"],
                alert["text"],
                recipient=recipient,
                fail=channel_name in failing,
            )
        except ChannelError as error:
            db.add_attempt(alert["id"], channel_name, "failed", str(error), now.isoformat())
            continue
        db.add_attempt(alert["id"], channel_name, "delivered", None, now.isoformat())
        db.update_alert(
            alert["id"],
            status="delivered",
            delivered_via=channel_name,
            escalation_step=idx,
            next_retry_at=None,
        )
        return "delivered"
    db.update_alert(alert["id"], status="failed")
    return "failed"


def deliver_channel(
    db: Database,
    alert: dict,
    channel_name: str,
    now: datetime,
    *,
    settings: Settings | None = None,
) -> bool:
    """Attempt delivery on a single named channel (used by escalation timers)."""
    raw_failures = alert["simulate_failures"]
    failing = set(raw_failures.split(",")) if raw_failures else set()
    registry = get_channel_registry(settings)
    adapter = registry[channel_name]
    user = db.get_user(alert["user_id"])
    try:
        adapter.send(
            alert["user_id"],
            alert["text"],
            recipient=user.get("email"),
            fail=channel_name in failing,
        )
    except ChannelError as error:
        db.add_attempt(alert["id"], channel_name, "failed", str(error), now.isoformat())
        return False
    db.add_attempt(alert["id"], channel_name, "delivered", None, now.isoformat())
    db.update_alert(alert["id"], delivered_via=channel_name)
    return True
