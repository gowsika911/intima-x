"""Alert pipeline: classify, duplicate check, quiet hours, deliver."""
from datetime import datetime, timedelta

from .classifier import classify
from .config import DEDUPE_WINDOW_MINUTES, get_settings
from .db import Database
from .dedupe import find_duplicate, fingerprint
from .embeddings import embed_text
from .quiet_hours import is_quiet
from .router import deliver


def process_alert(db: Database, user_id: str, source: str, text: str, now: datetime,
                  simulate_failures: list[str] | None = None) -> dict:
    settings = get_settings()
    user = db.get_user(user_id)
    query_embedding = embed_text(text, kind="query")
    feedback = db.relevant_feedback(user_id, query_embedding, limit=3)
    classification = classify(text, feedback, query_embedding=query_embedding)
    since = (now - timedelta(minutes=DEDUPE_WINDOW_MINUTES)).isoformat()
    recent = db.recent_alerts(user_id, since)
    duplicate = find_duplicate(
        text,
        recent,
        query_embedding=query_embedding,
        semantic_threshold=settings.semantic_duplicate_threshold,
    )
    if duplicate is None and query_embedding is not None:
        semantic = db.find_semantic_duplicate(
            user_id, since, query_embedding, settings.semantic_duplicate_threshold
        )
        if semantic is not None:
            duplicate = (semantic[0], "semantic", semantic[1])

    alert_id = db.insert_alert(
        user_id=user_id, source=source, text=text, fingerprint=fingerprint(text),
        urgency=classification.urgency, matched_rule=classification.matched_rule,
        needs_ml=int(classification.needs_ml), status="received",
        simulate_failures=",".join(simulate_failures or []), received_at=now.isoformat(),
        embedding=query_embedding)

    if duplicate:
        original_id, kind, _ = duplicate
        db.update_alert(alert_id, status="suppressed", duplicate_of=original_id, dedupe_kind=kind)
    elif classification.urgency != "critical" and is_quiet(
        now, user["quiet_start"], user["quiet_end"]
    ):
        db.update_alert(alert_id, status="held")
    else:
        created = db.get_alert(alert_id)
        if created is None:
            raise RuntimeError(f"Alert {alert_id} not found after insert")
        deliver(db, created, now)
    result = db.get_alert(alert_id)
    if result is None:
        raise RuntimeError(f"Alert {alert_id} not found after processing")
    return result


def release_held(db: Database, user_id: str, now: datetime) -> list[dict]:
    """Deliver held alerts once the user's quiet hours have ended."""
    user = db.get_user(user_id)
    if is_quiet(now, user["quiet_start"], user["quiet_end"]):
        return []
    released = []
    for alert in db.held_alerts(user_id):
        deliver(db, alert, now)
        updated = db.get_alert(alert["id"])
        if updated is not None:
            released.append(updated)
    return released
