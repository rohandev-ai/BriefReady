"""Gemini structured-output generation and strict Pydantic validation."""

from __future__ import annotations

import hashlib
import logging
import time
from typing import Any

import httpx2
import requests
from google.genai import errors, types
from pydantic import BaseModel, ConfigDict, Field, ValidationError, model_validator

from app.ai.client import create_gemini_client, validate_llm_settings
from app.ai.exceptions import (
    LLMProviderError,
    LLMRateLimitError,
    LLMResponseValidationError,
    LLMTimeoutError,
    redact_secret,
)
from app.ai.prompts import SYSTEM_INSTRUCTION, build_user_prompt
from app.config import Settings, get_settings
from app.schemas import (
    AssumptionItem,
    ClarificationQuestion,
    DeliverableItem,
    ProjectBrief,
    RequirementsBreakdown,
)

logger = logging.getLogger(__name__)


class LLMAnalysisOutput(BaseModel):
    """Structured JSON schema expected from Gemini.

    Mirrors `AnalysisResponse` verbatim except `original_request` is omitted so
    the backend always attaches the exact submitted request text itself.
    """

    model_config = ConfigDict(extra="forbid")

    requirements: RequirementsBreakdown = Field(
        ...,
        description="Requirements grouped into confirmed, unclear, and missing lists.",
    )
    unsupported_assumptions: list[AssumptionItem] = Field(
        ...,
        description="Assumptions not backed by explicit client statements.",
    )
    clarification_questions: list[ClarificationQuestion] = Field(
        ...,
        description="Targeted questions to resolve open ambiguities and gaps.",
    )
    deliverables: list[DeliverableItem] = Field(
        ...,
        description="Expected deliverables derived from the request.",
    )
    project_brief: ProjectBrief = Field(
        ...,
        description="Structured project brief draft.",
    )

    @model_validator(mode="after")
    def validate_unique_ids(self) -> "LLMAnalysisOutput":
        all_groups = (
            ("requirements.confirmed", self.requirements.confirmed),
            ("requirements.unclear", self.requirements.unclear),
            ("requirements.missing", self.requirements.missing),
            ("unsupported_assumptions", self.unsupported_assumptions),
            ("clarification_questions", self.clarification_questions),
            ("deliverables", self.deliverables),
        )
        seen: dict[str, str] = {}
        for group_name, items in all_groups:
            for item in items:
                if item.id in seen:
                    raise ValueError(
                        f"Duplicate ID '{item.id}' found in '{group_name}' "
                        f"(already used in '{seen[item.id]}')."
                    )
                seen[item.id] = group_name
        return self


def build_gemini_response_schema() -> dict[str, Any]:
    """Return a copy of LLMAnalysisOutput's JSON schema compatible with Gemini.

    Strips unsupported `minLength` keywords while retaining full Pydantic
    `min_length` enforcement during post-generation validation.
    """
    raw_schema = LLMAnalysisOutput.model_json_schema()
    return _strip_unsupported_keywords(raw_schema)


def _strip_unsupported_keywords(node: Any) -> Any:
    if isinstance(node, dict):
        return {
            key: _strip_unsupported_keywords(value)
            for key, value in node.items()
            if key != "minLength"
        }
    if isinstance(node, list):
        return [_strip_unsupported_keywords(item) for item in node]
    return node


def _translate_api_error(exc: errors.APIError, api_key: str) -> Exception:
    code = getattr(exc, "code", None)
    safe_msg = redact_secret(str(exc), api_key)

    if code == 429:
        return LLMRateLimitError(f"Gemini rate limit or quota exceeded: {safe_msg}")
    if code == 504:
        return LLMTimeoutError(f"Gemini deadline exceeded: {safe_msg}")
    if code in (401, 403):
        return LLMProviderError(
            f"Gemini authentication failed (HTTP {code}).",
            status_code=code,
        )
    if code == 404:
        return LLMProviderError(
            f"Configured Gemini model is unavailable (HTTP {code}).",
            status_code=code,
        )
    return LLMProviderError(
        f"Gemini API error (HTTP {code or 'unknown'}): {safe_msg}",
        status_code=code if isinstance(code, int) else None,
    )


def _request_fingerprint(project_request: str) -> str:
    """Return a short non-PII SHA-256 prefix for correlating logs without storing text."""
    return hashlib.sha256(project_request.encode("utf-8")).hexdigest()[:8]


def generate_analysis(
    project_request: str,
    *,
    settings: Settings | None = None,
) -> LLMAnalysisOutput:
    """Call Gemini with structured JSON output and validate against LLMAnalysisOutput."""
    resolved_settings = settings or get_settings()
    api_key, model_id, timeout_ms = validate_llm_settings(resolved_settings)
    req_hash = _request_fingerprint(project_request)

    started = time.monotonic()
    client = None
    try:
        client = create_gemini_client(api_key=api_key, timeout_ms=timeout_ms)
        response = client.models.generate_content(
            model=model_id,
            contents=build_user_prompt(project_request),
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                temperature=0.1,
                response_mime_type="application/json",
                response_json_schema=build_gemini_response_schema(),
            ),
        )
    except errors.APIError as exc:
        elapsed = time.monotonic() - started
        logger.warning(
            "Gemini API error (model=%s, status=%s, elapsed=%.2fs, request_len=%d, req_hash=%s)",
            model_id,
            getattr(exc, "code", None),
            elapsed,
            len(project_request),
            req_hash,
        )
        raise _translate_api_error(exc, api_key) from None
    except (TimeoutError, httpx2.TimeoutException, requests.Timeout) as exc:
        elapsed = time.monotonic() - started
        logger.warning(
            "Gemini request timed out (model=%s, elapsed=%.2fs, request_len=%d, req_hash=%s): %s",
            model_id,
            elapsed,
            len(project_request),
            req_hash,
            redact_secret(str(exc), api_key),
        )
        raise LLMTimeoutError("Gemini request timed out.") from None
    except (OSError, httpx2.RequestError) as exc:
        elapsed = time.monotonic() - started
        logger.warning(
            "Gemini network error (model=%s, elapsed=%.2fs, request_len=%d, req_hash=%s): %s",
            model_id,
            elapsed,
            len(project_request),
            req_hash,
            redact_secret(str(exc), api_key),
        )
        raise LLMProviderError("Network error while contacting Gemini.") from None
    finally:
        if client is not None and hasattr(client, "close"):
            try:
                client.close()
            except Exception:
                pass

    elapsed = time.monotonic() - started
    raw_text = getattr(response, "text", None)
    if not raw_text or not raw_text.strip():
        logger.warning(
            "Gemini returned empty response (model=%s, elapsed=%.2fs, request_len=%d, req_hash=%s)",
            model_id,
            elapsed,
            len(project_request),
            req_hash,
        )
        raise LLMResponseValidationError("Gemini returned an empty response.")

    try:
        parsed = LLMAnalysisOutput.model_validate_json(raw_text)
    except ValidationError as exc:
        logger.warning(
            "Gemini response failed schema validation (model=%s, elapsed=%.2fs, req_hash=%s, errors=%d)",
            model_id,
            elapsed,
            req_hash,
            exc.error_count(),
        )
        raise LLMResponseValidationError(
            "Gemini returned JSON that does not satisfy the analysis schema."
        ) from None

    logger.info(
        "Gemini structured analysis succeeded (model=%s, elapsed=%.2fs, request_len=%d, req_hash=%s)",
        model_id,
        elapsed,
        len(project_request),
        req_hash,
    )
    return parsed
