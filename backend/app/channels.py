"""Simulated delivery channels. Real FCM / SMTP / SMS connectors replace these in Phase 5."""


class ChannelError(Exception):
    """Raised when a channel cannot deliver."""


class SimulatedChannel:
    def __init__(self, name: str) -> None:
        self.name = name

    def send(self, user_id: str, text: str, fail: bool = False) -> str:
        if fail:
            raise ChannelError(f"{self.name} unavailable")
        return f"{self.name} sent to {user_id}"


CHANNELS = {name: SimulatedChannel(name) for name in ("push", "sms", "email")}
