from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Application settings loaded from environment variables and backend/.env."""

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    llm_api_key: str = Field(default="your_llm_api_key_here", repr=False)
    llm_model: str = "your_llm_model_here"
    llm_timeout_seconds: int = Field(default=45, gt=0, le=120)
    frontend_origin: str = "http://localhost:5173"

    @field_validator("frontend_origin", mode="after")
    @classmethod
    def normalize_frontend_origin(cls, value: str) -> str:
        return value.strip().rstrip("/")


@lru_cache
def get_settings() -> Settings:
    return Settings()
