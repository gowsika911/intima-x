"""Central settings for the alert router (Phase 1 prototype)."""

DEDUPE_WINDOW_MINUTES = 30
NEAR_DUPLICATE_THRESHOLD = 0.75
DEFAULT_QUIET_START = "22:00"
DEFAULT_QUIET_END = "07:00"
CHANNEL_CHAIN = ("push", "sms", "email")
