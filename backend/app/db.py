"""SQLite storage. A new connection per call keeps the prototype thread-safe."""
import sqlite3
from contextlib import contextmanager

from .config import DEFAULT_QUIET_END, DEFAULT_QUIET_START

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    user_id TEXT PRIMARY KEY, quiet_start TEXT NOT NULL, quiet_end TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, source TEXT NOT NULL,
    text TEXT NOT NULL, fingerprint TEXT NOT NULL, urgency TEXT NOT NULL,
    matched_rule TEXT, needs_ml INTEGER NOT NULL, status TEXT NOT NULL,
    duplicate_of INTEGER, dedupe_kind TEXT, simulate_failures TEXT NOT NULL DEFAULT '',
    received_at TEXT NOT NULL, delivered_via TEXT);
CREATE TABLE IF NOT EXISTS delivery_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, alert_id INTEGER NOT NULL, channel TEXT NOT NULL,
    status TEXT NOT NULL, error TEXT, attempted_at TEXT NOT NULL);
"""


class Database:
    def __init__(self, path: str) -> None:
        self.path = path
        with self._connect() as conn:
            conn.executescript(SCHEMA)

    @contextmanager
    def _connect(self):
        conn = sqlite3.connect(self.path)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()

    def get_user(self, user_id: str) -> dict:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM users WHERE user_id=?", (user_id,)).fetchone()
            if row is None:
                conn.execute("INSERT INTO users VALUES (?,?,?)",
                             (user_id, DEFAULT_QUIET_START, DEFAULT_QUIET_END))
                return {"user_id": user_id, "quiet_start": DEFAULT_QUIET_START,
                        "quiet_end": DEFAULT_QUIET_END}
            return dict(row)

    def set_quiet_hours(self, user_id: str, start: str, end: str) -> dict:
        self.get_user(user_id)
        with self._connect() as conn:
            conn.execute("UPDATE users SET quiet_start=?, quiet_end=? WHERE user_id=?",
                         (start, end, user_id))
        return self.get_user(user_id)

    def insert_alert(self, **fields) -> int:
        columns = ", ".join(fields)
        marks = ", ".join("?" for _ in fields)
        with self._connect() as conn:
            cursor = conn.execute(f"INSERT INTO alerts ({columns}) VALUES ({marks})",
                                  tuple(fields.values()))
            return cursor.lastrowid

    def update_alert(self, alert_id: int, **fields) -> None:
        assignments = ", ".join(f"{name}=?" for name in fields)
        with self._connect() as conn:
            conn.execute(f"UPDATE alerts SET {assignments} WHERE id=?",
                         (*fields.values(), alert_id))

    def get_alert(self, alert_id: int) -> dict | None:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM alerts WHERE id=?", (alert_id,)).fetchone()
            return dict(row) if row else None

    def recent_alerts(self, user_id: str, since_iso: str) -> list[dict]:
        """Earlier non-suppressed alerts for the user inside the dedupe window."""
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT id, text, fingerprint FROM alerts WHERE user_id=? AND received_at>=? "
                "AND status!='suppressed' ORDER BY id", (user_id, since_iso)).fetchall()
            return [dict(r) for r in rows]

    def held_alerts(self, user_id: str) -> list[dict]:
        with self._connect() as conn:
            rows = conn.execute("SELECT * FROM alerts WHERE user_id=? AND status='held' ORDER BY id",
                                (user_id,)).fetchall()
            return [dict(r) for r in rows]

    def add_attempt(self, alert_id: int, channel: str, status: str, error: str | None, at: str) -> None:
        with self._connect() as conn:
            conn.execute("INSERT INTO delivery_attempts (alert_id, channel, status, error, attempted_at) "
                         "VALUES (?,?,?,?,?)", (alert_id, channel, status, error, at))

    def attempts_for(self, alert_id: int) -> list[dict]:
        with self._connect() as conn:
            rows = conn.execute("SELECT channel, status, error, attempted_at FROM delivery_attempts "
                                "WHERE alert_id=? ORDER BY id", (alert_id,)).fetchall()
            return [dict(r) for r in rows]

    def metrics(self) -> dict:
        with self._connect() as conn:
            counts = {r["status"]: r["n"] for r in conn.execute(
                "SELECT status, COUNT(*) AS n FROM alerts GROUP BY status")}
            fallbacks = conn.execute("SELECT COUNT(*) FROM delivery_attempts "
                                     "WHERE status='delivered' AND channel!='push'").fetchone()[0]
        total = sum(counts.values())
        delivered, failed = counts.get("delivered", 0), counts.get("failed", 0)
        noise = counts.get("suppressed", 0) + counts.get("held", 0)
        return {
            "total_alerts": total, "by_status": counts,
            "noise_reduction_pct": round(100 * noise / total, 1) if total else 0.0,
            "delivery_success_pct": round(100 * delivered / (delivered + failed), 1)
            if (delivered + failed) else None,
            "fallbacks_used": fallbacks,
        }
