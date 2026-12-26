"""Alert pipeline: classify, duplicate check, quiet hours, deliver, escalate, digest, retry."""
from __future__ import annotations

from datetime import datetime, timedelta

from .channels import ChannelError, get_channel_registry
from .classifier import classify
from .config import CHANNEL_CHAIN, DEDUPE_WINDOW_MINUTES, Settings, get_settings
from .db import Database
from .dedupe import find_duplicate, fingerprint
from .embeddings import embed_text
from .quiet_hours import is_quiet
from .router import deliver, deliver_channel


def _schedule_escalation_if_needed(
    db: Database,
    alert: dict,
    now: datetime,
    delay_seconds: int,
) -> None:
    if (
        alert["status"] == "delivered"
        and alert["urgency"] in {"critical", "high"}
        and alert["acknowledged_at"] is None
        and alert.get("escalation_step", 0) < len(CHANNEL_CHAIN) - 1
    ):
        db.update_alert(
            alert["id"],
            next_escalation_at=now + timedelta(seconds=delay_seconds),
        )


def process_alert(
    db: Database,
    user_id: str,
    source: str,
    text: str,
    now: datetime,
    simulate_failures: list[str] | None = None,
    settings: Settings | None = None,
) -> dict:
    cfg = settings or get_settings()
    user = db.get_user(user_id)
    query_embedding = embed_text(text, kind="query")
    feedback = db.relevant_feedback(user_id, query_embedding, limit=3)
    custom_rules = db.list_rules(user_id)
    classification = classify(
        text,
        feedback,
        query_embedding=query_embedding,
        custom_rules=custom_rules,
    )
    since = (now - timedelta(minutes=DEDUPE_WINDOW_MINUTES)).isoformat()
    recent = db.recent_alerts(user_id, since)
    duplicate = find_duplicate(
        text,
        recent,
        query_embedding=query_embedding,
        semantic_threshold=cfg.semantic_duplicate_threshold,
    )
    if duplicate is None and query_embedding is not None:
        semantic = db.find_semantic_duplicate(
            user_id, since, query_embedding, cfg.semantic_duplicate_threshold
        )
        if semantic is not None:
            duplicate = (semantic[0], "semantic", semantic[1])

    alert_id = db.insert_alert(
        user_id=user_id,
        source=source,
        text=text,
        fingerprint=fingerprint(text),
        urgency=classification.urgency,
        matched_rule=classification.matched_rule,
        needs_ml=int(classification.needs_ml),
        status="received",
        simulate_failures=",".join(simulate_failures or []),
        received_at=now.isoformat(),
        embedding=query_embedding,
    )

    if duplicate:
        original_id, kind, _ = duplicate
        db.update_alert(alert_id, status="suppressed", duplicate_of=original_id, dedupe_kind=kind)
    elif classification.urgency != "critical" and is_quiet(
        now, user["quiet_start"], user["quiet_end"]
    ):
        db.update_alert(alert_id, status="held")
    elif classification.urgency == "low" and user.get("digest_enabled", True):
        db.update_alert(alert_id, status="digest_pending")
    else:
        created = db.get_alert(alert_id)
        if created is None:
            raise RuntimeError(f"Alert {alert_id} not found after insert")
        outcome = deliver(db, created, now, settings=cfg)
        after_deliver = db.get_alert(alert_id)
        if after_deliver is not None:
            if outcome == "delivered":
                delay = int(
                    user.get("escalation_delay_seconds") or cfg.default_escalation_delay_seconds
                )
                _schedule_escalation_if_needed(db, after_deliver, now, delay)
            elif outcome == "failed":
                db.update_alert(
                    alert_id,
                    retry_count=0,
                    next_retry_at=now + timedelta(seconds=cfg.retry_base_seconds),
                )

    result = db.get_alert(alert_id)
    if result is None:
        raise RuntimeError(f"Alert {alert_id} not found after processing")
    return result


def release_held(
    db: Database,
    user_id: str,
    now: datetime,
    settings: Settings | None = None,
) -> list[dict]:
    """Deliver held alerts once the user's quiet hours have ended."""
    cfg = settings or get_settings()
    user = db.get_user(user_id)
    if is_quiet(now, user["quiet_start"], user["quiet_end"]):
        return []
    released = []
    for alert in db.held_alerts(user_id):
        if alert["urgency"] == "low" and user.get("digest_enabled", True):
            db.update_alert(alert["id"], status="digest_pending")
        else:
            deliver(db, alert, now, settings=cfg)
        updated = db.get_alert(alert["id"])
        if updated is not None:
            released.append(updated)
    return released


def run_escalations(
    db: Database,
    now: datetime,
    user_id: str | None = None,
    settings: Settings | None = None,
) -> list[dict]:
    """Escalate unacknowledged critical/high alerts along Push -> SMS -> Email."""
    cfg = settings or get_settings()
    escalated: list[dict] = []
    for alert in db.due_escalations(now, user_id=user_id):
        next_step = int(alert.get("escalation_step", 0)) + 1
        if next_step >= len(CHANNEL_CHAIN):
            db.update_alert(alert["id"], next_escalation_at=None)
            continue
        channel_name = CHANNEL_CHAIN[next_step]
        deliver_channel(db, alert, channel_name, now, settings=cfg)
        user = db.get_user(alert["user_id"])
        delay = int(user.get("escalation_delay_seconds") or cfg.default_escalation_delay_seconds)
        next_at = now + timedelta(seconds=delay) if next_step < len(CHANNEL_CHAIN) - 1 else None
        db.update_alert(alert["id"], escalation_step=next_step, next_escalation_at=next_at)
        updated = db.get_alert(alert["id"])
        if updated is not None:
            escalated.append(updated)
    return escalated


def run_retries(
    db: Database,
    now: datetime,
    user_id: str | None = None,
    settings: Settings | None = None,
) -> list[dict]:
    """Retry failed alerts with exponential backoff until max_retry_attempts."""
    cfg = settings or get_settings()
    retried: list[dict] = []
    for alert in db.due_retries(now, cfg.max_retry_attempts, user_id=user_id):
        attempt_num = int(alert.get("retry_count", 0)) + 1
        outcome = deliver(db, alert, now, settings=cfg)
        if outcome == "delivered":
            db.update_alert(alert["id"], retry_count=attempt_num, next_retry_at=None)
        else:
            next_at = (
                now + timedelta(seconds=cfg.retry_base_seconds * (2 ** attempt_num))
                if attempt_num < cfg.max_retry_attempts
                else None
            )
            db.update_alert(alert["id"], retry_count=attempt_num, next_retry_at=next_at)
        updated = db.get_alert(alert["id"])
        if updated is not None:
            retried.append(updated)
    return retried


def send_daily_digest(
    db: Database,
    user_id: str,
    now: datetime,
    settings: Settings | None = None,
) -> dict:
    """Bundle pending low-priority alerts into a single daily digest delivery."""
    cfg = settings or get_settings()
    pending = db.pending_digest_alerts(user_id)
    if not pending:
        return {"count": 0, "status": "empty", "alert_ids": [], "channel": None}

    summary_lines = [f"- [{item['source']}] {item['text']}" for item in pending]
    digest_text = f"Daily Digest ({len(pending)} low-priority alerts):\n" + "\n".join(summary_lines)
    registry = get_channel_registry(cfg)
    user = db.get_user(user_id)
    delivered_channel: str | None = None
    for channel_name in ("email", "push", "sms"):
        try:
            registry[channel_name].send(user_id, digest_text, recipient=user.get("email"))
            delivered_channel = channel_name
            break
        except ChannelError:
            continue

    alert_ids = [item["id"] for item in pending]
    if delivered_channel is None:
        return {"count": len(pending), "status": "failed", "alert_ids": alert_ids, "channel": None}

    for alert_id in alert_ids:
        db.add_attempt(alert_id, delivered_channel, "delivered", None, now.isoformat())
        db.update_alert(
            alert_id,
            status="digested",
            delivered_via=delivered_channel,
            digest_sent_at=now,
        )
    return {
        "count": len(pending),
        "status": "digested",
        "alert_ids": alert_ids,
        "channel": delivered_channel,
    }
