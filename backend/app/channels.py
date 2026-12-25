"""Delivery channel adapters behind a single ChannelAdapter interface.

Simulated adapters are used by default unless real provider credentials
(SMTP, Web Push, or Telegram) are explicitly configured in settings.
"""
from __future__ import annotations

import smtplib
from email.message import EmailMessage
from typing import Protocol

import httpx

from .config import Settings, get_settings


class ChannelError(Exception):
    """Raised when a channel cannot deliver."""


class ChannelAdapter(Protocol):
    name: str
    mode: str
    is_simulated: bool

    def send(
        self,
        user_id: str,
        text: str,
        *,
        recipient: str | None = None,
        fail: bool = False,
    ) -> str: ...


class SimulatedChannel:
    """Default simulated delivery adapter (no external network/device call)."""

    def __init__(self, name: str) -> None:
        self.name = name
        self.mode = "simulated"
        self.is_simulated = True

    def send(
        self,
        user_id: str,
        text: str,
        *,
        recipient: str | None = None,
        fail: bool = False,
    ) -> str:
        if fail:
            raise ChannelError(f"{self.name} unavailable (simulated)")
        target = recipient or user_id
        return f"[simulated:{self.name}] delivered to {target}"


class SmtpEmailChannel:
    """SMTP email delivery adapter."""

    def __init__(self, settings: Settings) -> None:
        self.name = "email"
        self.mode = "smtp"
        self.is_simulated = False
        self._settings = settings

    def send(
        self,
        user_id: str,
        text: str,
        *,
        recipient: str | None = None,
        fail: bool = False,
    ) -> str:
        if fail:
            raise ChannelError("email unavailable (injected failure)")
        to_addr = recipient
        if not to_addr or to_addr.endswith(".invalid"):
            raise ChannelError("SMTP recipient email is missing or invalid")
        msg = EmailMessage()
        msg["Subject"] = "Intima-X Alert Notification"
        sender = self._settings.smtp_from or self._settings.smtp_user or "noreply@intima-x.local"
        msg["From"] = sender
        msg["To"] = to_addr
        msg.set_content(text)
        try:
            with smtplib.SMTP(
                self._settings.smtp_host, self._settings.smtp_port, timeout=10
            ) as smtp:
                if self._settings.smtp_use_tls:
                    smtp.starttls()
                if self._settings.smtp_user:
                    smtp.login(self._settings.smtp_user, self._settings.smtp_password)
                smtp.send_message(msg)
        except OSError as exc:
            raise ChannelError(f"SMTP delivery failed: {exc}") from exc
        return f"smtp delivered to {to_addr}"


class WebPushChannel:
    """Web Push webhook/endpoint delivery adapter."""

    def __init__(self, settings: Settings) -> None:
        self.name = "push"
        self.mode = "webpush"
        self.is_simulated = False
        self._endpoint = settings.webpush_endpoint

    def send(
        self,
        user_id: str,
        text: str,
        *,
        recipient: str | None = None,
        fail: bool = False,
    ) -> str:
        if fail:
            raise ChannelError("push unavailable (injected failure)")
        try:
            response = httpx.post(
                self._endpoint,
                json={"user_id": user_id, "recipient": recipient, "text": text},
                timeout=8.0,
            )
            response.raise_for_status()
        except httpx.HTTPError as exc:
            raise ChannelError(f"Web Push delivery failed: {exc}") from exc
        return f"webpush delivered to {user_id}"


class TelegramChannel:
    """Telegram Bot API adapter (used for SMS/instant-message escalation slot)."""

    def __init__(self, settings: Settings) -> None:
        self.name = "sms"
        self.mode = "telegram"
        self.is_simulated = False
        self._token = settings.telegram_bot_token
        self._chat_id = settings.telegram_chat_id

    def send(
        self,
        user_id: str,
        text: str,
        *,
        recipient: str | None = None,
        fail: bool = False,
    ) -> str:
        if fail:
            raise ChannelError("telegram unavailable (injected failure)")
        url = f"https://api.telegram.org/bot{self._token}/sendMessage"
        try:
            response = httpx.post(
                url,
                json={"chat_id": self._chat_id, "text": f"[Intima-X] {text}"},
                timeout=8.0,
            )
            response.raise_for_status()
        except httpx.HTTPError as exc:
            raise ChannelError(f"Telegram delivery failed: {exc}") from exc
        return f"telegram delivered to chat {self._chat_id}"


def get_channel_registry(settings: Settings | None = None) -> dict[str, ChannelAdapter]:
    """Build channel adapters from settings, defaulting each slot to SimulatedChannel."""
    cfg = settings or get_settings()
    push: ChannelAdapter = (
        WebPushChannel(cfg) if cfg.webpush_endpoint else SimulatedChannel("push")
    )
    sms: ChannelAdapter = (
        TelegramChannel(cfg)
        if cfg.telegram_bot_token and cfg.telegram_chat_id
        else SimulatedChannel("sms")
    )
    email: ChannelAdapter = (
        SmtpEmailChannel(cfg) if cfg.smtp_host else SimulatedChannel("email")
    )
    return {"push": push, "sms": sms, "email": email}


def describe_channels(settings: Settings | None = None) -> list[dict[str, object]]:
    """Return channel adapter metadata so UI/docs can label simulated channels clearly."""
    registry = get_channel_registry(settings)
    return [
        {
            "channel": key,
            "mode": adapter.mode,
            "simulated": adapter.is_simulated,
        }
        for key, adapter in registry.items()
    ]


CHANNELS: dict[str, ChannelAdapter] = get_channel_registry()
