"""Typed exceptions and secret-redaction helpers for the AI pipeline."""


def redact_secret(message: str, secret: str | None) -> str:
    """Replace any occurrence of the configured API key with a placeholder."""
    if secret and secret in message:
        return message.replace(secret, "[REDACTED]")
    return message


class AnalysisPipelineError(Exception):
    """Base error for failures inside the AI analysis pipeline."""


class LLMConfigurationError(AnalysisPipelineError):
    """Raised when required LLM settings are missing or still placeholders."""


class LLMTimeoutError(AnalysisPipelineError):
    """Raised when the LLM provider request times out or exceeds its deadline."""


class LLMRateLimitError(AnalysisPipelineError):
    """Raised when the LLM provider returns a rate-limit or quota error."""


class LLMProviderError(AnalysisPipelineError):
    """Raised when the LLM provider fails with an auth, model, or network error."""

    def __init__(self, message: str, *, status_code: int | None = None) -> None:
        super().__init__(message)
        self.status_code = status_code


class LLMResponseValidationError(AnalysisPipelineError):
    """Raised when LLM output is empty, malformed JSON, or violates schema rules."""
