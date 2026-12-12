"""Quiet-hours check. Supports windows that cross midnight (e.g. 22:00 to 07:00)."""
from datetime import datetime, time


def _parse(value: str) -> time:
    hour, minute = value.split(":")
    return time(int(hour), int(minute))


def is_quiet(now: datetime, start: str, end: str) -> bool:
    start_time, end_time, current = _parse(start), _parse(end), now.time()
    if start_time == end_time:
        return False
    if start_time < end_time:
        return start_time <= current < end_time
    return current >= start_time or current < end_time
