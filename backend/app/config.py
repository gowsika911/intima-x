import secrets
from functools import lru_cache

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_INSECURE_SECRET_MARKERS = {
    "development-only-change-this-secret",
    "replace-with-a-random-secret-at-least-32-characters",
    "change-me",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "development"
    app_host: str = "127.0.0.1"
    app_port: int = 8000
    database_url: str = "sqlite:///./alerts.db"
    jwt_secret_key: str = Field(default_factory=lambda: secrets.token_urlsafe(32), min_length=24)
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(default=30, ge=1, le=1440)
    ingestion_api_key: str = ""
    ingestion_user_id: str = "system"
    cors_origins: str = "http://localhost:5173"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = ""
    ollama_embed_model: str = ""
    ollama_timeout_seconds: float = Field(default=8.0, ge=1, le=60)
    embeddings_enabled: bool = True
    embedding_model: str = "intfloat/multilingual-e5-small"
    embedding_dim: int = Field(default=384, ge=64, le=4096)
    semantic_duplicate_threshold: float = Field(default=0.86, ge=0.5, le=0.99)

    # Optional encryption at rest (Fernet base64 key; blank = plaintext)
    data_encryption_key: str = ""

    # Optional real delivery providers (Simulated adapters are used by default)
    smtp_host: str = ""
    smtp_port: int = Field(default=587, ge=1, le=65535)
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = ""
    smtp_use_tls: bool = True
    webpush_endpoint: str = ""
    fcm_server_key: str = ""
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_from_number: str = ""
    telegram_bot_token: str = ""
    telegram_chat_id: str = ""

    # Escalation, backoff retry, and background worker settings
    default_escalation_delay_seconds: int = Field(default=300, ge=1, le=86400)
    retry_base_seconds: int = Field(default=30, ge=1, le=3600)
    max_retry_attempts: int = Field(default=3, ge=1, le=10)
    worker_interval_seconds: int = Field(default=15, ge=0, le=3600)

    @property
    def allowed_origins(self) -> list[str]:
        return [
            v.strip()
            for v in self.cors_origins.split(",")
            if v.strip() and v.strip() != "*"
        ]

    @model_validator(mode="after")
    def _validate_production_security(self) -> "Settings":
        if self.app_env.lower() == "production":
            if (
                self.jwt_secret_key in _INSECURE_SECRET_MARKERS
                or len(self.jwt_secret_key) < 32
            ):
                raise ValueError(
                    "Production requires a strong JWT_SECRET_KEY (>= 32 random characters)."
                )
            raw_origins = [v.strip() for v in self.cors_origins.split(",") if v.strip()]
            if not raw_origins or "*" in raw_origins:
                raise ValueError(
                    "Production requires explicit CORS_ORIGINS without wildcard '*'."
                )
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


DEDUPE_WINDOW_MINUTES = 30
NEAR_DUPLICATE_THRESHOLD = 0.75
DEFAULT_QUIET_START = "22:00"
DEFAULT_QUIET_END = "07:00"
CHANNEL_CHAIN = ("push", "sms", "email")
