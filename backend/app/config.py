from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "development"
    app_host: str = "127.0.0.1"
    app_port: int = 8000
    database_url: str = "sqlite:///./alerts.db"
    jwt_secret_key: str = Field(default="development-only-change-this-secret", min_length=24)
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

    @property
    def allowed_origins(self) -> list[str]:
        return [v.strip() for v in self.cors_origins.split(",") if v.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


DEDUPE_WINDOW_MINUTES = 30
NEAR_DUPLICATE_THRESHOLD = 0.75
DEFAULT_QUIET_START = "22:00"
DEFAULT_QUIET_END = "07:00"
CHANNEL_CHAIN = ("push", "sms", "email")
