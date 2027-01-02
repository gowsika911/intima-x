"""Repeatable noise, delivery, Push-only baseline, and latency evaluation script.

Run from repository root:
    .\.venv\Scripts\python.exe backend/evaluate.py
"""
from __future__ import annotations

import json
import os
import platform
import statistics
import sys
import time
from datetime import datetime, timedelta
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app import service  # noqa: E402
from app.channels import ChannelError, SimulatedChannel  # noqa: E402
from app.config import Settings  # noqa: E402
from app.db import Database  # noqa: E402


def _build_stream() -> list[tuple[str, str, datetime, list[str]]]:
    day = datetime(2026, 12, 25, 14, 0)
    night = datetime(2026, 12, 25, 23, 30)
    stream: list[tuple[str, str, datetime, list[str]]] = []

    # 20 unique daytime alerts (critical, high, normal, low + simulated failures)
    day_items = [
        ("monitoring", "Server down in production", []),
        ("security", "Security breach detected on auth node", ["push"]),
        ("campus", "Avasaram: lab server down", []),
        ("lms", "Exam hall ticket released", ["push"]),
        ("lms", "Assignment due today at 5 PM", []),
        ("finance", "Payment due for semester registration", ["push", "sms"]),
        ("library", "Library will open at 9", []),
        ("admin", "Department meeting at 3 PM", []),
        ("marketing", "Weekend sale: 50% discount", []),
        ("events", "Optional webinar on cloud basics", []),
        ("monitoring", "Primary database node unreachable", ["push"]),
        ("lms", "Exam timetable published for CSE", []),
        ("transport", "Bus route changed for Sulur", ["push"]),
        ("campus", "Hostel water maintenance at 4 PM", []),
        ("portal", "Student portal password policy update", []),
        ("marketing", "Newsletter: monthly campus highlights", []),
        ("monitoring", "Gateway timeout on checkout API", ["push", "sms", "email"]),
        ("lms", "Project review slots announced", []),
        ("finance", "Scholarship form submission reminder", ["push"]),
        ("monitoring", "Cache cluster memory at 95 percent", ["push", "sms", "email"]),
    ]
    for idx, (src, txt, fails) in enumerate(day_items):
        stream.append((src, txt, day + timedelta(minutes=idx), fails))

    # 6 exact duplicates within 30-min window
    for idx in range(6):
        stream.append((
            day_items[idx][0],
            day_items[idx][1],
            day + timedelta(minutes=idx + 5),
            [],
        ))

    # 4 near-duplicates within 30-min window
    near_items: list[tuple[str, str, datetime, list[str]]] = [
        ("lms", "Reminder: assignment due today at 5 PM!", day + timedelta(minutes=10), []),
        ("lms", "Exam hall ticket is released today", day + timedelta(minutes=11), []),
        ("monitoring", "Server down in production cluster!", day + timedelta(minutes=12), []),
        ("transport", "Bus route changed for Sulur route", day + timedelta(minutes=15), []),
    ]
    stream.extend(near_items)

    # 6 night-time non-critical alerts (held until 07:00)
    night_items: list[tuple[str, str, datetime, list[str]]] = [
        ("library", "Reading room extended until 9 PM", night, []),
        ("lms", "Lab manual PDF uploaded", night + timedelta(minutes=2), []),
        ("admin", "Tomorrow morning assembly notice", night + timedelta(minutes=4), []),
        ("portal", "Course feedback form open", night + timedelta(minutes=6), []),
        ("events", "Photography club meetup tomorrow", night + timedelta(minutes=8), []),
        ("finance", "Fee receipt portal maintenance", night + timedelta(minutes=10), []),
    ]
    stream.extend(night_items)

    # 2 night-time critical alerts (must bypass quiet hours)
    stream.append(
        ("monitoring", "Critical outage on main router", night + timedelta(minutes=12), [])
    )
    stream.append(
        ("security", "Emergency: unauthorized root login", night + timedelta(minutes=14), ["push"])
    )
    return stream


def _push_only_baseline(stream: list[tuple[str, str, datetime, list[str]]]) -> dict:
    adapter = SimulatedChannel("push")
    delivered = 0
    failed = 0
    for idx, (_src, text, _ts, fails) in enumerate(stream):
        try:
            adapter.send("baseline-user", text, fail="push" in fails)
            delivered += 1
        except ChannelError:
            failed += 1
        _ = idx
    total = len(stream)
    return {
        "total_alerts": total,
        "noise_reduction_pct": 0.0,
        "delivered": delivered,
        "failed": failed,
        "delivery_success_pct": round(100.0 * delivered / total, 1),
    }


def main() -> None:
    stream = _build_stream()
    latencies_ms: list[float] = []
    with TemporaryDirectory() as tmp:
        db = Database(f"sqlite:///{Path(tmp) / 'eval_stream.db'}", create_schema=True)
        try:
            cfg = Settings(
                jwt_secret_key="eval-only-secret-key-with-32-chars",
                embeddings_enabled=False,
            )
            # Disable low-priority digest batching so held vs delivered counts stay explicit
            db.set_preferences(
                "eval-user",
                quiet_start="22:00",
                quiet_end="07:00",
                digest_enabled=False,
                escalation_delay_seconds=300,
            )
            t0 = time.perf_counter()
            for src, text, ts, fails in stream:
                s0 = time.perf_counter()
                service.process_alert(db, "eval-user", src, text, ts, fails, settings=cfg)
                latencies_ms.append((time.perf_counter() - s0) * 1000.0)
            total_s = time.perf_counter() - t0
            metrics = db.metrics("eval-user")
            released = service.release_held(
                db, "eval-user", datetime(2026, 12, 26, 7, 30), settings=cfg
            )
        finally:
            db.engine.dispose()

    sorted_lat = sorted(latencies_ms)
    p95_idx = min(len(sorted_lat) - 1, int(0.95 * len(sorted_lat)))
    result = {
        "machine": {
            "platform": platform.platform(),
            "processor": platform.processor(),
            "cpu_count": os.cpu_count(),
            "python": platform.python_version(),
        },
        "intima_x": metrics | {
            "released_after_quiet_hours": len(released),
            "avg_latency_ms": round(statistics.mean(latencies_ms), 2),
            "p95_latency_ms": round(sorted_lat[p95_idx], 2),
            "throughput_alerts_per_sec": round(len(stream) / total_s, 1),
        },
        "push_only_baseline": _push_only_baseline(stream),
    }
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
