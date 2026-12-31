"""Isolated Gemini API connection test for BriefReady (Phase 7 Step 1).

Usage (from D:\\BriefReady\\backend):
    .\\.venv\\Scripts\\python.exe tests\\test_gemini_connection.py

Reads LLM_API_KEY and LLM_MODEL exclusively through `app.config.get_settings()`
and never prints API keys, environment variables, or request headers.
"""

from __future__ import annotations

import sys
import time
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from google import genai
from google.genai import errors, types

from app.config import get_settings

PLACEHOLDER_KEYS = {"", "your_llm_api_key_here", "your_api_key_here"}
PLACEHOLDER_MODELS = {"", "your_llm_model_here", "your_model_here"}
TEST_PROMPT = "Reply with a short plain-text confirmation (max 6 words)."
REQUEST_TIMEOUT_SECONDS = 35
REQUEST_TIMEOUT_MS = REQUEST_TIMEOUT_SECONDS * 1000


def _redact(message: str, secret: str) -> str:
    if secret and secret in message:
        return message.replace(secret, "[REDACTED]")
    return message


def main() -> int:
    settings = get_settings()
    api_key = settings.llm_api_key.strip()
    model_id = settings.llm_model.strip()

    if api_key in PLACEHOLDER_KEYS or api_key.startswith("your_"):
        print("SKIPPED: No real LLM_API_KEY is configured in backend/.env.", flush=True)
        return 0

    if model_id in PLACEHOLDER_MODELS or model_id.startswith("your_"):
        print("SKIPPED: No real LLM_MODEL is configured in backend/.env.", flush=True)
        return 0

    print(f"Model: {model_id}", flush=True)
    print(
        f"Sending test request to Gemini (timeout: {REQUEST_TIMEOUT_SECONDS}s, retries disabled)...",
        flush=True,
    )

    started = time.monotonic()
    client: genai.Client | None = None
    try:
        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(
                timeout=REQUEST_TIMEOUT_MS,
                retry_options=types.HttpRetryOptions(attempts=1),
            ),
        )
        response = client.models.generate_content(
            model=model_id,
            contents=TEST_PROMPT,
        )
    except errors.APIError as exc:
        elapsed = time.monotonic() - started
        code = getattr(exc, "code", None)
        status = getattr(exc, "status", None)
        safe_msg = _redact(str(exc), api_key)

        if code in (401, 403):
            print(
                f"FAILED (authentication/permission error, HTTP {code}, {elapsed:.1f}s): {safe_msg}",
                flush=True,
            )
        elif code == 404:
            print(
                f"FAILED (model unavailable or not found, HTTP {code}, {elapsed:.1f}s): {safe_msg}",
                flush=True,
            )
        elif code == 429:
            print(
                f"FAILED (quota or rate limit exceeded, HTTP {code}, {elapsed:.1f}s): {safe_msg}",
                flush=True,
            )
        elif code == 400:
            print(
                f"FAILED (invalid request or API key format, HTTP {code}, {elapsed:.1f}s): {safe_msg}",
                flush=True,
            )
        else:
            label = f"HTTP {code}" if code is not None else (status or "API error")
            print(f"FAILED ({label}, {elapsed:.1f}s): {safe_msg}", flush=True)
        return 1
    except TimeoutError as exc:
        elapsed = time.monotonic() - started
        safe_msg = _redact(str(exc), api_key)
        print(f"FAILED (request timed out after {elapsed:.1f}s): {safe_msg}", flush=True)
        return 1
    except OSError as exc:
        elapsed = time.monotonic() - started
        safe_msg = _redact(str(exc), api_key)
        print(f"FAILED (network error, {elapsed:.1f}s): {safe_msg}", flush=True)
        return 1
    except Exception as exc:
        elapsed = time.monotonic() - started
        safe_msg = _redact(str(exc), api_key)
        print(f"FAILED (unexpected {type(exc).__name__}, {elapsed:.1f}s): {safe_msg}", flush=True)
        return 1
    finally:
        if client is not None and hasattr(client, "close"):
            try:
                client.close()
            except Exception:
                pass

    elapsed = time.monotonic() - started
    text = (getattr(response, "text", None) or "").strip()
    if not text:
        print(f"FAILED ({elapsed:.1f}s): Gemini returned an empty response.", flush=True)
        return 1

    print(f"Response ({elapsed:.1f}s): {text[:160]}", flush=True)
    print("SUCCESS: Connected to Gemini API.", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
