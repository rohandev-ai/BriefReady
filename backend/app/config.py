from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


def _strip_surrounding_quotes(value: str) -> str:
    cleaned = value.strip()
    if len(cleaned) >= 2 and cleaned[0] == cleaned[-1] and cleaned[0] in ("'", '"'):
        cleaned = cleaned[1:-1].strip()
    return cleaned


class Settings(BaseSettings):
    """Application settings loaded from process environment variables and optional backend/.env."""

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        env_ignore_empty=True,
        case_sensitive=False,
        extra="ignore",
    )

    llm_api_key: str = Field(default="your_llm_api_key_here", repr=False)
    llm_model: str = "your_llm_model_here"
    llm_timeout_seconds: int = Field(default=45, gt=0, le=120)
    frontend_origin: str = "http://localhost:5173"

    @field_validator("llm_api_key", "llm_model", mode="after")
    @classmethod
    def normalize_llm_values(cls, value: str) -> str:
        return _strip_surrounding_quotes(value)

    @field_validator("frontend_origin", mode="after")
    @classmethod
    def normalize_frontend_origin(cls, value: str) -> str:
        return _strip_surrounding_quotes(value).rstrip("/")


def get_settings() -> Settings:
    """Return fresh settings from the live runtime environment (avoids stale serverless caches)."""
    return Settings()
