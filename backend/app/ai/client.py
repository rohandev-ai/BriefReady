"""Gemini client factory and configuration validation."""

from google import genai
from google.genai import types

from app.ai.exceptions import LLMConfigurationError
from app.config import Settings

_PLACEHOLDER_KEYS = frozenset({"", "your_llm_api_key_here", "your_api_key_here"})
_PLACEHOLDER_MODELS = frozenset({"", "your_llm_model_here", "your_model_here"})


def validate_llm_settings(settings: Settings) -> tuple[str, str, int]:
    """Validate required LLM configuration values without exposing secrets."""
    api_key = settings.llm_api_key.strip()
    model_id = settings.llm_model.strip()

    if api_key in _PLACEHOLDER_KEYS or api_key.lower().startswith("your_"):
        raise LLMConfigurationError("LLM API key is not configured.")

    if model_id in _PLACEHOLDER_MODELS or model_id.lower().startswith("your_"):
        raise LLMConfigurationError("LLM model ID is not configured.")

    timeout_ms = settings.llm_timeout_seconds * 1000
    return api_key, model_id, timeout_ms


def create_gemini_client(api_key: str, timeout_ms: int) -> genai.Client:
    """Create a Gemini client with explicit API key, bounded timeout, and single attempt."""
    return genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(
            timeout=timeout_ms,
            retry_options=types.HttpRetryOptions(attempts=1),
        ),
    )
