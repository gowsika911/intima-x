"""Optional Fernet encryption-at-rest helper for alert payloads."""
from __future__ import annotations

import logging
from functools import lru_cache

from cryptography.fernet import Fernet, InvalidToken

logger = logging.getLogger(__name__)
_PREFIX = "enc:v1:"


@lru_cache(maxsize=4)
def _get_fernet(key: str) -> Fernet | None:
    cleaned = key.strip()
    if not cleaned:
        return None
    try:
        return Fernet(cleaned.encode("utf-8"))
    except Exception:
        logger.warning("Invalid DATA_ENCRYPTION_KEY format; storing plaintext.")
        return None


def encrypt_text(text: str, key: str) -> str:
    fernet = _get_fernet(key)
    if fernet is None:
        return text
    token = fernet.encrypt(text.encode("utf-8")).decode("utf-8")
    return f"{_PREFIX}{token}"


def decrypt_text(value: str, key: str) -> str:
    if not value.startswith(_PREFIX):
        return value
    fernet = _get_fernet(key)
    if fernet is None:
        return value
    token = value[len(_PREFIX):].encode("utf-8")
    try:
        return fernet.decrypt(token).decode("utf-8")
    except InvalidToken:
        logger.warning("Could not decrypt stored alert text with configured key.")
        return "[encrypted payload]"
