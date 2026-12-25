"""Delivery with a fallback chain. Provider adapters remain simulated until configured."""
from datetime import datetime

from .channels import CHANNELS, ChannelError
from .config import CHANNEL_CHAIN
from .db import Database


def deliver(db: Database, alert: dict, now: datetime) -> str:
    raw_failures = alert["simulate_failures"]
    failing = set(raw_failures.split(",")) if raw_failures else set()
    for channel_name in CHANNEL_CHAIN:
        try:
            CHANNELS[channel_name].send(
                alert["user_id"], alert["text"], fail=channel_name in failing
            )
        except ChannelError as error:
            db.add_attempt(alert["id"], channel_name, "failed", str(error), now.isoformat())
            continue
        db.add_attempt(alert["id"], channel_name, "delivered", None, now.isoformat())
        db.update_alert(alert["id"], status="delivered", delivered_via=channel_name)
        return "delivered"
    db.update_alert(alert["id"], status="failed")
    return "failed"
