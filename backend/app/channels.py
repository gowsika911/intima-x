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


class FcmPushChannel:
    """Firebase Cloud Messaging (FCM) push adapter for mobile app notifications."""

    def __init__(self, settings: Settings) -> None:
        self.name = "push"
        self.mode = "fcm"
        self.is_simulated = False
        self._server_key = settings.fcm_server_key

    def send(
        self,
        user_id: str,
        text: str,
        *,
        recipient: str | None = None,
        fail: bool = False,
    ) -> str:
        if fail:
            raise ChannelError("fcm unavailable (injected failure)")
        if not recipient or "@" in recipient:
            raise ChannelError("No FCM device token configured for user")
        try:
            response = httpx.post(
                "https://fcm.googleapis.com/fcm/send",
                headers={
                    "Authorization": f"key={self._server_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "to": recipient,
                    "notification": {
                        "title": "Intima-X Alert",
                        "body": text[:200],
                    },
                    "data": {"user_id": user_id, "text": text},
                },
                timeout=8.0,
            )
            response.raise_for_status()
        except httpx.HTTPError as exc:
            raise ChannelError(f"FCM delivery failed: {exc}") from exc
        return f"fcm delivered to {user_id}"


class TwilioSmsChannel:
    """Twilio SMS gateway adapter for cellular escalation alerts."""

    def __init__(self, settings: Settings) -> None:
        self.name = "sms"
        self.mode = "twilio"
        self.is_simulated = False
        self._account_sid = settings.twilio_account_sid
        self._auth_token = settings.twilio_auth_token
        self._from_number = settings.twilio_from_number

    def send(
        self,
        user_id: str,
        text: str,
        *,
        recipient: str | None = None,
        fail: bool = False,
    ) -> str:
        if fail:
            raise ChannelError("twilio unavailable (injected failure)")
        if not recipient or "@" in recipient:
            raise ChannelError("No phone number configured for user")
        url = (
            f"https://api.twilio.com/2010-04-01/Accounts/"
            f"{self._account_sid}/Messages.json"
        )
        try:
            response = httpx.post(
                url,
                auth=(self._account_sid, self._auth_token),
                data={
                    "From": self._from_number,
                    "To": recipient,
                    "Body": f"[Intima-X] {text[:320]}",
                },
                timeout=8.0,
            )
            response.raise_for_status()
        except httpx.HTTPError as exc:
            raise ChannelError(f"Twilio SMS delivery failed: {exc}") from exc
        return f"twilio sms delivered to {recipient}"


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
    if cfg.fcm_server_key:
        push: ChannelAdapter = FcmPushChannel(cfg)
    elif cfg.webpush_endpoint:
        push = WebPushChannel(cfg)
    else:
        push = SimulatedChannel("push")

    if cfg.twilio_account_sid and cfg.twilio_auth_token and cfg.twilio_from_number:
        sms: ChannelAdapter = TwilioSmsChannel(cfg)
    elif cfg.telegram_bot_token and cfg.telegram_chat_id:
        sms = TelegramChannel(cfg)
    else:
        sms = SimulatedChannel("sms")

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
