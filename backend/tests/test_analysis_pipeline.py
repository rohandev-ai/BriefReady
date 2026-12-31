"""Deterministic tests for the Gemini analysis pipeline and FastAPI endpoint.

All tests mock the Gemini client — NO live Gemini API calls are made.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
import json
import logging
import socket
import sys
import threading
import time
import unittest
import urllib.error
import urllib.request
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import httpx2
import requests
import uvicorn
from google.genai import errors

from app.ai import (
    LLMConfigurationError,
    LLMProviderError,
    LLMRateLimitError,
    LLMResponseValidationError,
    LLMTimeoutError,
    build_gemini_response_schema,
    generate_analysis,
)
from app.ai.client import create_gemini_client
from app.ai.prompts import SYSTEM_INSTRUCTION
from app.config import Settings
from app.main import app
from app.schemas import (
    MAX_PROJECT_REQUEST_LENGTH,
    MIN_PROJECT_REQUEST_LENGTH,
    AnalysisRequest,
    AnalysisResponse,
    AssumptionItem,
    ProjectBrief,
)
from app.services import analyze_project_request

FAKE_SECRET = "FAKE-TEST-SECRET-KEY-987654321"
SAMPLE_REQUEST = (
    "  We need a redesigned website before Q3 launch. "
    "Clients should book consultations and pay a deposit online.  "
)

REQUEST_A = (
    "Build a bakery website where customers can browse cakes and submit custom order inquiries."
)
REQUEST_A_QUOTE = "browse cakes and submit custom order inquiries."
REQUEST_B = (
    "Create a fitness mobile app with workout logging, daily goals, and push reminders."
)
REQUEST_B_QUOTE = "workout logging, daily goals, and push reminders."
REQUEST_C = (
    "Design a portfolio site for an architect showcasing residential projects and contact details."
)
REQUEST_C_QUOTE = "showcasing residential projects and contact details."


def _make_distinct_llm_payload(
    *,
    prefix: str,
    title: str,
    description: str,
    quote: str,
    overview: str,
    objective: str,
    unresolved_title: str,
    question_text: str,
    deliverable_title: str,
    acceptance_text: str,
) -> dict:
    return {
        "requirements": {
            "confirmed": [
                {
                    "id": f"{prefix}-c1",
                    "title": title,
                    "description": description,
                    "status": "confirmed",
                    "evidence": {"quote": quote},
                    "reason": "Explicitly stated by the client.",
                    "category": "functional",
                }
            ],
            "unclear": [],
            "missing": [
                {
                    "id": f"{prefix}-m1",
                    "title": unresolved_title,
                    "description": f"{unresolved_title} was not mentioned.",
                    "status": "missing",
                    "evidence": None,
                    "reason": "Not mentioned in the request.",
                    "category": "general",
                }
            ],
        },
        "unsupported_assumptions": [],
        "clarification_questions": [
            {
                "id": f"{prefix}-q1",
                "question": question_text,
                "priority": "high",
                "related_area": title,
                "context": "Clarifies scope before implementation.",
            }
        ],
        "deliverables": [
            {
                "id": f"{prefix}-d1",
                "title": deliverable_title,
                "phase": "Build",
            }
        ],
        "project_brief": {
            "overview": overview,
            "objectives": [objective],
            "confirmed_scope": [title],
            "unresolved_decisions": [unresolved_title],
            "acceptance_criteria": [acceptance_text],
        },
    }


def _bakery_payload() -> dict:
    return _make_distinct_llm_payload(
        prefix="bakery",
        title="Cake browsing and custom order inquiries",
        description="Customers can browse cakes and submit custom order inquiries.",
        quote=REQUEST_A_QUOTE,
        overview="Build a bakery website for cake browsing and custom order inquiries.",
        objective="Enable customers to inquire about custom cakes online.",
        unresolved_title="Bakery inquiry destination",
        question_text="Where should custom cake inquiries be delivered?",
        deliverable_title="Bakery website build",
        acceptance_text="Visitors can browse cakes and submit an inquiry form.",
    )


def _fitness_payload() -> dict:
    return _make_distinct_llm_payload(
        prefix="fitness",
        title="Workout logging and goal reminders",
        description="App supports workout logging, daily goals, and push reminders.",
        quote=REQUEST_B_QUOTE,
        overview="Create a fitness mobile app with workout logging, daily goals, and reminders.",
        objective="Help users track workouts and daily fitness goals.",
        unresolved_title="Target mobile platforms",
        question_text="Should the fitness app target iOS, Android, or both?",
        deliverable_title="Fitness mobile app build",
        acceptance_text="Users can log workouts, set daily goals, and receive reminders.",
    )


def _architect_payload() -> dict:
    return _make_distinct_llm_payload(
        prefix="arch",
        title="Residential project portfolio and contact details",
        description="Showcase residential architecture projects and contact details.",
        quote=REQUEST_C_QUOTE,
        overview="Design an architect portfolio showcasing residential projects and contact info.",
        objective="Present completed residential architecture work clearly.",
        unresolved_title="Portfolio photography source",
        question_text="Who will supply the residential project photographs?",
        deliverable_title="Architect portfolio site",
        acceptance_text="Site displays residential projects and contact information.",
    )


class _IsolatedFakeClient:
    """Thread-safe per-request fake Gemini client with zero shared MagicMock state."""

    def __init__(self, handler) -> None:
        self._handler = handler
        self.captured_contents: list[str] = []
        self.close_count = 0
        self.models = SimpleNamespace(generate_content=self._generate_content)

    def _generate_content(self, *, model: str, contents: str, config) -> SimpleNamespace:
        self.captured_contents.append(contents)
        return self._handler(model=model, contents=contents, config=config)

    def close(self) -> None:
        self.close_count += 1


def _valid_llm_payload() -> dict:
    return {
        "requirements": {
            "confirmed": [
                {
                    "id": "req-c1",
                    "title": "Website redesign before Q3 launch",
                    "description": "Refresh the marketing website before Q3.",
                    "status": "confirmed",
                    "evidence": {"quote": "redesigned website before Q3 launch."},
                    "reason": "Explicitly requested.",
                    "category": "timeline",
                },
                {
                    "id": "req-c2",
                    "title": "Claimed mobile app",
                    "description": "Model falsely marked this confirmed.",
                    "status": "confirmed",
                    "evidence": {"quote": "native iOS mobile app"},
                    "reason": "Inferred by model.",
                    "category": "functional",
                },
            ],
            "unclear": [
                {
                    "id": "req-u1",
                    "title": "Deposit amount and refund terms",
                    "description": "Online deposit is mentioned without pricing or policy.",
                    "status": "unclear",
                    "evidence": {"quote": "pay a deposit online."},
                    "reason": "Missing amount and rules.",
                    "category": "functional",
                }
            ],
            "missing": [
                {
                    "id": "req-m1",
                    "title": "Payment gateway selection",
                    "description": "No payment processor named.",
                    "status": "missing",
                    "evidence": None,
                    "reason": "Needed for deposit checkout.",
                    "category": "integration",
                }
            ],
        },
        "unsupported_assumptions": [
            {
                "id": "asm-1",
                "statement": "Stripe will be used for deposits.",
                "risk": "high",
                "basis": "Not stated in request.",
                "impact": "Scope shifts if another provider is chosen.",
            }
        ],
        "clarification_questions": [
            {
                "id": "q-1",
                "question": "Which payment provider should process deposits?",
                "priority": "high",
                "related_area": "Payments",
                "context": "Determines checkout integration.",
            }
        ],
        "deliverables": [
            {
                "id": "del-1",
                "title": "Discovery summary and confirmed scope",
                "phase": "Discovery",
            }
        ],
        "project_brief": {
            "overview": "Redesign the website before Q3 with consultation booking and deposits.",
            "objectives": ["Launch redesign before Q3"],
            "confirmed_scope": [
                "Website redesign before Q3 launch",
                "Claimed mobile app",
            ],
            "unresolved_decisions": ["Payment provider", "Deposit pricing"],
            "acceptance_criteria": ["Users can book and pay a deposit online"],
        },
    }


def _fake_settings(**overrides) -> Settings:
    values = {
        "llm_api_key": FAKE_SECRET,
        "llm_model": "gemini-2.5-flash",
        "llm_timeout_seconds": 45,
        "frontend_origin": "http://localhost:5173",
    }
    values.update(overrides)
    return Settings(**values)


def _mock_client_returning(text: str | None) -> MagicMock:
    client = MagicMock()
    client.models.generate_content.return_value = SimpleNamespace(text=text)
    return client


def _mock_client_raising(exc: Exception) -> MagicMock:
    client = MagicMock()
    client.models.generate_content.side_effect = exc
    return client


def _make_api_error(code: int, message: str) -> errors.APIError:
    return errors.APIError(
        code,
        {"error": {"code": code, "message": message, "status": "ERROR"}},
    )


class AnalysisPipelineUnitTests(unittest.TestCase):
    def test_schema_sanitization_strips_min_length_and_omits_original_request(self) -> None:
        schema = build_gemini_response_schema()
        serialized = json.dumps(schema)
        self.assertNotIn("minLength", serialized)
        self.assertNotIn("original_request", schema["properties"])
        self.assertIn("requirements", schema["properties"])
        self.assertIn("unsupported_assumptions", schema["properties"])
        self.assertIn("project_brief", schema["properties"])

    def test_acceptance_criteria_labelled_as_proposed_in_schema_and_prompt(self) -> None:
        field_desc = (ProjectBrief.model_fields["acceptance_criteria"].description or "").lower()
        self.assertIn("proposed acceptance criteria", field_desc)
        self.assertIn("requires client confirmation", field_desc)
        self.assertIn("not approved client commitments", field_desc)
        prompt_lower = SYSTEM_INSTRUCTION.lower()
        self.assertIn("proposed acceptance criteria", prompt_lower)
        self.assertIn("requires client confirmation", prompt_lower)
        self.assertIn("do not phrase them as agreed client commitments", prompt_lower)
        self.assertIn("do not reclassify mentioned-but-undecided topics as \"missing\"", prompt_lower)
        self.assertIn("unresolved_decisions`: must include every item", prompt_lower)
        self.assertIn("do not embed raw internal ids", prompt_lower)

    def test_unsupported_assumptions_labelled_as_warnings_in_schema_and_prompt(self) -> None:
        stmt_desc = (AssumptionItem.model_fields["statement"].description or "").lower()
        self.assertIn("explicit warning", stmt_desc)
        self.assertIn("do not assume:", stmt_desc)
        self.assertIn("not a confirmed requirement", stmt_desc)
        prompt_lower = SYSTEM_INSTRUCTION.lower()
        self.assertIn("do not assume: [unconfirmed feature or decision].", prompt_lower)
        self.assertIn("'launch soon' means within one month", prompt_lower)
        self.assertIn("never phrase an unsupported assumption as a confirmed requirement", prompt_lower)

    def test_evidence_description_faithfulness_in_prompt_and_gemini_schema(self) -> None:
        prompt_lower = SYSTEM_INSTRUCTION.lower()
        self.assertIn("modern and premium", prompt_lower)
        self.assertIn("fast, easy to use, and visually attractive", prompt_lower)
        self.assertIn("e-commerce website", prompt_lower)
        self.assertIn("payment gateway", prompt_lower)
        self.assertIn("inventory management", prompt_lower)
        self.assertIn("order tracking", prompt_lower)
        self.assertIn("do not interpret \"launch soon\"", prompt_lower)
        self.assertIn("smallest exact verbatim substring", prompt_lower)
        self.assertIn("keep a broad confirmed capability in `confirmed`", prompt_lower)

        schema = build_gemini_response_schema()
        defs = schema["$defs"]
        req_props = defs["RequirementItem"]["properties"]
        ev_props = defs["RequirementEvidence"]["properties"]
        pb_props = defs["ProjectBrief"]["properties"]

        self.assertIn("do not add unstated features", req_props["title"]["description"].lower())
        self.assertIn("strictly bounded by the supporting evidence quote", req_props["description"]["description"].lower())
        self.assertIn("smallest exact", ev_props["quote"]["description"].lower())
        self.assertIn("grounded strictly in the client request", pb_props["overview"]["description"].lower())
        self.assertIn("only scope items explicitly supported by requirements.confirmed", pb_props["confirmed_scope"]["description"].lower())

    def test_missing_vs_unclear_boundary_in_prompt_and_gemini_schema(self) -> None:
        prompt_lower = SYSTEM_INSTRUCTION.lower()
        self.assertIn("i need an e-commerce website with a payment gateway.", prompt_lower)
        self.assertIn("build a website.", prompt_lower)
        self.assertIn("make the website modern and premium.", prompt_lower)
        self.assertIn("launch soon.", prompt_lower)
        self.assertIn("do not invent speculative missing features", prompt_lower)
        self.assertIn("keep a broad confirmed capability in `confirmed`", prompt_lower)
        self.assertIn("never bundle a mentioned topic", prompt_lower)

        schema = build_gemini_response_schema()
        req_group_props = schema["$defs"]["RequirementsBreakdown"]["properties"]
        self.assertIn(
            "even if implementation details remain unresolved",
            req_group_props["confirmed"]["description"].lower(),
        )
        self.assertIn(
            "mentioned by the client",
            req_group_props["unclear"]["description"].lower(),
        )
        self.assertIn(
            "not mentioned at all",
            req_group_props["missing"]["description"].lower(),
        )

    def test_scope_coverage_question_and_deliverable_rules_in_prompt_and_gemini_schema(
        self,
    ) -> None:
        prompt_lower = SYSTEM_INSTRUCTION.lower()

        # Conditional operational decision coverage (NOT mandatory checklist)
        self.assertIn("conditional operational decision coverage (not a mandatory checklist)", prompt_lower)
        self.assertIn("content source:", prompt_lower)
        self.assertIn("product catalogues:", prompt_lower)
        self.assertIn("contact forms or inquiry systems:", prompt_lower)
        self.assertIn("approval responsibility:", prompt_lower)
        self.assertIn("hosting, domain, and ongoing maintenance:", prompt_lower)
        self.assertIn("not mandatory for every project", prompt_lower)
        self.assertIn("never downgrade it", prompt_lower)

        # Clarification question quality
        self.assertIn("non-technical client", prompt_lower)
        self.assertIn("avoid unnecessary technical jargon", prompt_lower)
        self.assertIn("do not ask for information already explicitly provided", prompt_lower)
        self.assertIn("do not ask questions about unrequested or irrelevant features", prompt_lower)
        self.assertIn("do not force a question for every missing item", prompt_lower)

        # Deliverable discipline
        self.assertIn("grounded primarily in `requirements.confirmed`", prompt_lower)
        self.assertIn("do not turn every `missing` requirement into a separate deliverable", prompt_lower)
        self.assertIn("do not present unconfirmed features as agreed commitments", prompt_lower)
        self.assertIn("mark it as proposed or conditional", prompt_lower)
        self.assertIn("never put raw internal ids", prompt_lower)
        self.assertIn("in `depends_on`", prompt_lower)

        # Inspect actual serialized Gemini JSON schema (not docstrings alone)
        schema = build_gemini_response_schema()
        defs = schema["$defs"]

        q_schema = defs["ClarificationQuestion"]
        self.assertIn("client-friendly", q_schema["description"].lower())
        self.assertIn("technical jargon", q_schema["description"].lower())
        self.assertIn("unrequested features", q_schema["description"].lower())
        self.assertIn("non-technical client", q_schema["properties"]["question"]["description"].lower())
        self.assertIn("already-provided info", q_schema["properties"]["question"]["description"].lower())
        self.assertIn("scope, cost, implementation, or delivery", q_schema["properties"]["context"]["description"].lower())

        d_schema = defs["DeliverableItem"]
        self.assertIn("confirmed requirements", d_schema["description"].lower())
        self.assertIn("proposed or conditional", d_schema["description"].lower())
        self.assertIn("proposed or conditional", d_schema["properties"]["title"]["description"].lower())
        self.assertIn("do not present unconfirmed features", d_schema["properties"]["description"]["description"].lower())
        self.assertIn("never include raw internal ids", d_schema["properties"]["depends_on"]["description"].lower())

    def test_client_uses_45s_timeout_and_single_attempt(self) -> None:
        with patch("app.ai.client.genai.Client") as mock_ctor:
            create_gemini_client(api_key=FAKE_SECRET, timeout_ms=45_000)
            _, kwargs = mock_ctor.call_args
            self.assertEqual(kwargs["api_key"], FAKE_SECRET)
            http_options = kwargs["http_options"]
            self.assertEqual(http_options.timeout, 45_000)
            self.assertEqual(http_options.retry_options.attempts, 1)

    def test_placeholder_key_raises_configuration_error(self) -> None:
        settings = _fake_settings(llm_api_key="your_llm_api_key_here")
        with self.assertRaises(LLMConfigurationError):
            generate_analysis(SAMPLE_REQUEST, settings=settings)

    def test_valid_generation_and_evidence_demotion_preserves_original_and_assumptions(self) -> None:
        client = _mock_client_returning(json.dumps(_valid_llm_payload()))
        with (
            patch("app.ai.generator.get_settings", return_value=_fake_settings()),
            patch("app.ai.generator.create_gemini_client", return_value=client),
        ):
            result = analyze_project_request(SAMPLE_REQUEST)

        self.assertIsInstance(result, AnalysisResponse)
        self.assertEqual(result.original_request, SAMPLE_REQUEST)
        # req-c1 has exact match; req-c2 had fabricated quote -> demoted to unclear
        self.assertEqual([item.id for item in result.requirements.confirmed], ["req-c1"])
        unclear_ids = [item.id for item in result.requirements.unclear]
        self.assertEqual(unclear_ids, ["req-c2", "req-u1"])
        demoted = next(item for item in result.requirements.unclear if item.id == "req-c2")
        self.assertIsNone(demoted.evidence)
        self.assertIn("Demoted from confirmed to unclear", demoted.reason)
        # Unsupported assumptions stay separate and formatted as explicit warnings
        self.assertEqual(len(result.unsupported_assumptions), 1)
        self.assertEqual(result.unsupported_assumptions[0].id, "asm-1")
        self.assertTrue(
            result.unsupported_assumptions[0].statement.startswith("Do not assume:")
        )
        # Project brief confirmed_scope excludes demoted req-c2 and keeps all unclear/missing items
        self.assertEqual(
            result.project_brief.confirmed_scope,
            ["Website redesign before Q3 launch"],
        )
        self.assertEqual(
            result.project_brief.unresolved_decisions,
            [
                "Payment provider",
                "Deposit pricing",
                "Claimed mobile app",
                "Deposit amount and refund terms",
                "Payment gateway selection",
            ],
        )
        # Request was passed inside delimiters to generate_content
        call_kwargs = client.models.generate_content.call_args.kwargs
        self.assertEqual(call_kwargs["model"], "gemini-2.5-flash")
        self.assertEqual(call_kwargs["config"].response_mime_type, "application/json")
        self.assertTrue(client.close.called)

    def test_invalid_json_rejected(self) -> None:
        client = _mock_client_returning("{not valid json")
        with patch("app.ai.generator.create_gemini_client", return_value=client):
            with self.assertRaises(LLMResponseValidationError):
                generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())

    def test_empty_response_rejected(self) -> None:
        client = _mock_client_returning("   ")
        with patch("app.ai.generator.create_gemini_client", return_value=client):
            with self.assertRaises(LLMResponseValidationError):
                generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())

    def test_invalid_enum_rejected(self) -> None:
        payload = _valid_llm_payload()
        payload["clarification_questions"][0]["priority"] = "urgent"
        client = _mock_client_returning(json.dumps(payload))
        with patch("app.ai.generator.create_gemini_client", return_value=client):
            with self.assertRaises(LLMResponseValidationError):
                generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())

    def test_mismatched_status_group_rejected(self) -> None:
        payload = _valid_llm_payload()
        payload["requirements"]["missing"][0]["status"] = "confirmed"
        client = _mock_client_returning(json.dumps(payload))
        with patch("app.ai.generator.create_gemini_client", return_value=client):
            with self.assertRaises(LLMResponseValidationError):
                generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())

    def test_extra_field_rejected(self) -> None:
        payload = _valid_llm_payload()
        payload["unexpected_extra"] = True
        client = _mock_client_returning(json.dumps(payload))
        with patch("app.ai.generator.create_gemini_client", return_value=client):
            with self.assertRaises(LLMResponseValidationError):
                generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())

    def test_duplicate_ids_rejected_across_groups(self) -> None:
        payload = _valid_llm_payload()
        payload["unsupported_assumptions"][0]["id"] = "req-c1"
        client = _mock_client_returning(json.dumps(payload))
        with patch("app.ai.generator.create_gemini_client", return_value=client):
            with self.assertRaises(LLMResponseValidationError):
                generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())

    def test_duplicate_ids_rejected_within_questions(self) -> None:
        payload = _valid_llm_payload()
        payload["clarification_questions"].append(
            {
                "id": "q-1",
                "question": "Another question?",
                "priority": "low",
            }
        )
        client = _mock_client_returning(json.dumps(payload))
        with patch("app.ai.generator.create_gemini_client", return_value=client):
            with self.assertRaises(LLMResponseValidationError):
                generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())

    def test_timeout_error_redacts_secret(self) -> None:
        client = _mock_client_raising(_make_api_error(504, f"deadline hit with key {FAKE_SECRET}"))
        with (
            patch("app.ai.generator.create_gemini_client", return_value=client),
            self.assertLogs("app.ai.generator", level="WARNING") as logs,
        ):
            with self.assertRaises(LLMTimeoutError) as ctx:
                generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())
        self.assertNotIn(FAKE_SECRET, str(ctx.exception))
        self.assertNotIn(FAKE_SECRET, "\n".join(logs.output))

    def test_python_timeout_error_mapped(self) -> None:
        client = _mock_client_raising(TimeoutError(f"timed out {FAKE_SECRET}"))
        with (
            patch("app.ai.generator.create_gemini_client", return_value=client),
            self.assertLogs("app.ai.generator", level="WARNING") as logs,
        ):
            with self.assertRaises(LLMTimeoutError):
                generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())
        self.assertNotIn(FAKE_SECRET, "\n".join(logs.output))

    def test_rate_limit_error_mapped_and_redacted(self) -> None:
        client = _mock_client_raising(_make_api_error(429, f"quota exceeded {FAKE_SECRET}"))
        with (
            patch("app.ai.generator.create_gemini_client", return_value=client),
            self.assertLogs("app.ai.generator", level="WARNING") as logs,
        ):
            with self.assertRaises(LLMRateLimitError) as ctx:
                generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())
        self.assertNotIn(FAKE_SECRET, str(ctx.exception))
        self.assertNotIn(FAKE_SECRET, "\n".join(logs.output))

    def test_auth_error_mapped_without_secret(self) -> None:
        client = _mock_client_raising(_make_api_error(403, f"forbidden {FAKE_SECRET}"))
        with patch("app.ai.generator.create_gemini_client", return_value=client):
            with self.assertRaises(LLMProviderError) as ctx:
                generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())
        self.assertEqual(ctx.exception.status_code, 403)
        self.assertNotIn(FAKE_SECRET, str(ctx.exception))

    def test_transport_timeouts_and_network_errors_mapped_safely(self) -> None:
        cases = [
            (httpx2.ReadTimeout(f"read timeout {FAKE_SECRET}"), LLMTimeoutError),
            (requests.Timeout(f"requests timeout {FAKE_SECRET}"), LLMTimeoutError),
            (httpx2.ConnectError(f"connect failed {FAKE_SECRET}"), LLMProviderError),
        ]
        for exc, expected_cls in cases:
            with self.subTest(exc=type(exc).__name__):
                client = _mock_client_raising(exc)
                with (
                    patch("app.ai.generator.create_gemini_client", return_value=client),
                    self.assertLogs("app.ai.generator", level="WARNING") as logs,
                ):
                    with self.assertRaises(expected_cls) as ctx:
                        generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())
                self.assertNotIn(FAKE_SECRET, str(ctx.exception))
                self.assertNotIn(FAKE_SECRET, "\n".join(logs.output))

    def test_settings_repr_hides_api_key(self) -> None:
        settings = _fake_settings()
        self.assertNotIn(FAKE_SECRET, repr(settings))

    def test_success_log_includes_non_pii_request_hash_only(self) -> None:
        client = _mock_client_returning(json.dumps(_valid_llm_payload()))
        with (
            patch("app.ai.generator.create_gemini_client", return_value=client),
            self.assertLogs("app.ai.generator", level="INFO") as logs,
        ):
            generate_analysis(SAMPLE_REQUEST, settings=_fake_settings())
        joined = "\n".join(logs.output)
        self.assertIn("req_hash=", joined)
        self.assertNotIn("consultations", joined)
        self.assertNotIn(FAKE_SECRET, joined)

    def test_service_evidence_check_uses_current_request_only(self) -> None:
        clients: list[_IsolatedFakeClient] = []

        def _handler(*, model: str, contents: str, config) -> SimpleNamespace:
            # Both requests receive A's bakery quote: valid for A, invalid for B.
            return SimpleNamespace(text=json.dumps(_bakery_payload()))

        def _factory(*, api_key: str, timeout_ms: int) -> _IsolatedFakeClient:
            client = _IsolatedFakeClient(_handler)
            clients.append(client)
            return client

        with (
            patch("app.ai.generator.get_settings", return_value=_fake_settings()),
            patch("app.ai.generator.create_gemini_client", side_effect=_factory),
        ):
            result_a = analyze_project_request(REQUEST_A)
            result_b = analyze_project_request(REQUEST_B)

        # Request A's quote is valid verbatim in REQUEST_A.
        self.assertEqual(result_a.original_request, REQUEST_A)
        self.assertEqual(len(result_a.requirements.confirmed), 1)
        self.assertEqual(
            result_a.requirements.confirmed[0].title,
            "Cake browsing and custom order inquiries",
        )
        self.assertEqual(len(result_a.requirements.unclear), 0)
        self.assertEqual(
            result_a.project_brief.confirmed_scope,
            ["Cake browsing and custom order inquiries"],
        )

        # Request A's quote must NOT verify against REQUEST_B.
        self.assertEqual(result_b.original_request, REQUEST_B)
        self.assertEqual(result_b.requirements.confirmed, [])
        self.assertEqual(len(result_b.requirements.unclear), 1)
        demoted = result_b.requirements.unclear[0]
        self.assertEqual(demoted.title, "Cake browsing and custom order inquiries")
        self.assertIsNone(demoted.evidence)
        self.assertIn("Demoted from confirmed to unclear", demoted.reason)
        self.assertEqual(result_b.project_brief.confirmed_scope, [])
        self.assertIn(
            "Cake browsing and custom order inquiries",
            result_b.project_brief.unresolved_decisions,
        )

        self.assertEqual(len(clients), 2)
        self.assertIsNot(clients[0], clients[1])
        self.assertIn(REQUEST_A, clients[0].captured_contents[0])
        self.assertIn(REQUEST_B, clients[1].captured_contents[0])
        self.assertTrue(all(c.close_count == 1 for c in clients))

    def test_a11_quality_rules_in_prompt_and_gemini_schema(self) -> None:
        prompt_lower = SYSTEM_INSTRUCTION.lower()

        # Rule 1: E-commerce / product catalogue content ownership
        self.assertIn("source of product information/content", prompt_lower)
        self.assertIn("who supplies product descriptions and images", prompt_lower)
        self.assertIn("who maintains or updates the catalogue", prompt_lower)
        self.assertIn("do not invent a requirement for a specific cms", prompt_lower)

        # Rule 2: Evidence quote fidelity
        self.assertIn("one contiguous substring", prompt_lower)
        self.assertIn("original capitalization, punctuation, quotation marks, and spelling", prompt_lower)
        self.assertIn("never join separate clauses with ellipses (...)", prompt_lower)
        self.assertIn("short exact anchor phrase", prompt_lower)

        # Rule 5: Clarification priority definitions & hosting/domain exception
        self.assertIn("do not automatically suppress hosting/domain questions", prompt_lower)
        self.assertIn("prevent reliable scoping or kickoff", prompt_lower)
        self.assertIn("operational or handoff details that affect effort", prompt_lower)
        self.assertIn("routine technical or launch setup", prompt_lower)
        self.assertIn("migration, compliance, existing infrastructure constraints", prompt_lower)

        # Rule 6: Deliverable grouping & conditional assets
        self.assertIn("distinct client-facing capabilities or phases", prompt_lower)
        self.assertIn("overly broad deliverable", prompt_lower)
        self.assertIn("excessive micro-deliverables", prompt_lower)
        self.assertIn("keep simple projects concise", prompt_lower)
        self.assertIn("never treat conditional work as already approved", prompt_lower)
        self.assertIn("only describe assets (copy, text, photographs, media) as client-provided", prompt_lower)
        self.assertIn("do not describe them as provided, supplied, or ready", prompt_lower)

        # Rule 7: Acceptance criteria mechanism neutrality + A1 warning preserved
        self.assertIn("proposed acceptance criteria — requires client confirmation", prompt_lower)
        self.assertIn("same abstraction level as the client's requirement", prompt_lower)
        self.assertIn("push or in-app notifications", prompt_lower)
        self.assertIn("form submission or email routing", prompt_lower)

        # Serialized Gemini JSON schema contains matching constraints
        schema = build_gemini_response_schema()
        defs = schema["$defs"]

        quote_desc = defs["RequirementEvidence"]["properties"]["quote"]["description"].lower()
        self.assertIn("contiguous character-for-character verbatim substring", quote_desc)
        self.assertIn("original capitalization, punctuation, quotation marks, and spelling", quote_desc)
        self.assertIn("ellipses (...)", quote_desc)

        priority_desc = defs["ClarificationQuestion"]["properties"]["priority"]["description"].lower()
        self.assertIn("'high'", priority_desc)
        self.assertIn("'medium'", priority_desc)
        self.assertIn("'low'", priority_desc)
        self.assertIn("hosting/domain configuration", priority_desc)
        self.assertIn("migration, compliance, or existing-infrastructure constraints", priority_desc)

        deliverable_schema = defs["DeliverableItem"]
        self.assertIn("distinct client-facing capabilities or phases", deliverable_schema["description"].lower())
        self.assertIn("overly broad umbrella deliverable", deliverable_schema["description"].lower())
        self.assertIn("excessive micro-deliverables", deliverable_schema["description"].lower())
        self.assertIn("client-provided", deliverable_schema["description"].lower())
        deliverable_desc_field = deliverable_schema["properties"]["description"]["description"].lower()
        self.assertIn("client-provided, supplied, or ready", deliverable_desc_field)
        self.assertIn("conditional wording", deliverable_desc_field)

        criteria_desc = defs["ProjectBrief"]["properties"]["acceptance_criteria"]["description"].lower()
        self.assertIn("proposed acceptance criteria — requires client confirmation", criteria_desc)
        self.assertIn("same abstraction level", criteria_desc)
        self.assertIn("push/in-app notifications", criteria_desc)
        self.assertIn("form submission/email routing", criteria_desc)

    def test_a11_mocked_pipeline_scenarios_a_through_d(self) -> None:
        scenarios = [
            (
                "Scenario A (UrbanThread)",
                "Build a mobile-friendly e-commerce clothing website with product pages, cart, online payments, and a contact page.",
                {
                    "requirements": {
                        "confirmed": [
                            {
                                "id": "ua-c1",
                                "title": "E-commerce clothing website with product pages and cart",
                                "description": "Online store with product pages and shopping cart.",
                                "status": "confirmed",
                                "evidence": {"quote": "e-commerce clothing website with product pages, cart"},
                                "reason": "Explicitly requested.",
                                "category": "functional",
                            }
                        ],
                        "unclear": [
                            {
                                "id": "ua-u1",
                                "title": "Payment provider selection",
                                "description": "Online payments requested without naming a provider.",
                                "status": "unclear",
                                "evidence": {"quote": "online payments"},
                                "reason": "Provider undecided.",
                                "category": "integration",
                            }
                        ],
                        "missing": [
                            {
                                "id": "ua-m1",
                                "title": "Product information source and catalogue updates",
                                "description": "No source or maintenance owner stated for product data.",
                                "status": "missing",
                                "evidence": None,
                                "reason": "Relevant for product-catalogue scoping.",
                                "category": "content",
                            }
                        ],
                    },
                    "unsupported_assumptions": [],
                    "clarification_questions": [
                        {
                            "id": "ua-q1",
                            "question": "Which payment provider do you want to use?",
                            "priority": "high",
                            "related_area": "Payment provider selection",
                        }
                    ],
                    "deliverables": [
                        {
                            "id": "ua-d1",
                            "title": "Storefront and product pages",
                            "description": "Responsive product browsing and detail pages (conditional on confirmed product data source).",
                            "phase": "Build",
                        },
                        {
                            "id": "ua-d2",
                            "title": "Cart and payment integration (conditional)",
                            "description": "Conditional on payment provider selection.",
                            "phase": "Build",
                        },
                    ],
                    "project_brief": {
                        "overview": "Build a mobile-friendly clothing e-commerce site.",
                        "objectives": ["Sell clothing online"],
                        "confirmed_scope": ["E-commerce clothing website with product pages and cart"],
                        "unresolved_decisions": [
                            "Payment provider selection",
                            "Product information source and catalogue updates",
                        ],
                        "acceptance_criteria": [
                            "Visitors can access the contact page using the agreed contact method."
                        ],
                    },
                },
                1,
                1,
            ),
            (
                "Scenario B (Sweet Crumbs)",
                "Create a bakery website with homepage, menu, about, and contact page. We will provide our logo.",
                {
                    "requirements": {
                        "confirmed": [
                            {
                                "id": "sb-c1",
                                "title": "Client-provided logo",
                                "description": "Client will supply the existing logo.",
                                "status": "confirmed",
                                "evidence": {"quote": "We will provide our logo."},
                                "reason": "Explicitly confirmed asset.",
                                "category": "content",
                            }
                        ],
                        "unclear": [],
                        "missing": [
                            {
                                "id": "sb-m1",
                                "title": "Website copy and product photography responsibility",
                                "description": "Owner for copy and product photos is not specified.",
                                "status": "missing",
                                "evidence": None,
                                "reason": "Needed before content integration.",
                                "category": "content",
                            }
                        ],
                    },
                    "unsupported_assumptions": [],
                    "clarification_questions": [
                        {
                            "id": "sb-q1",
                            "question": "Who will provide the written copy and product photos?",
                            "priority": "high",
                            "related_area": "Website copy and product photography responsibility",
                        }
                    ],
                    "deliverables": [
                        {
                            "id": "sb-d1",
                            "title": "Website pages with client logo and conditional content integration",
                            "description": "Incorporates client-provided logo; text and product photos integrated once asset responsibility is confirmed.",
                            "phase": "Build",
                        }
                    ],
                    "project_brief": {
                        "overview": "Bakery website featuring client-provided logo.",
                        "objectives": ["Present bakery menu and contact info"],
                        "confirmed_scope": ["Client-provided logo"],
                        "unresolved_decisions": [
                            "Website copy and product photography responsibility"
                        ],
                        "acceptance_criteria": [
                            "Client-provided logo displays across core pages."
                        ],
                    },
                },
                1,
                0,
            ),
            (
                "Scenario C (College mobile app)",
                "Build a mobile application for our college with events, announcements, academic updates, and notifications on Android and iOS.",
                {
                    "requirements": {
                        "confirmed": [
                            {
                                "id": "cc-c1",
                                "title": "College mobile application",
                                "description": "Mobile application for Android and iOS.",
                                "status": "confirmed",
                                "evidence": {"quote": "mobile application for our college"},
                                "reason": "Exact contiguous anchor quote.",
                                "category": "functional",
                            },
                            {
                                "id": "cc-c2",
                                "title": "Notifications",
                                "description": "Notify users about college updates.",
                                "status": "confirmed",
                                "evidence": {"quote": "notifications"},
                                "reason": "Explicitly requested.",
                                "category": "functional",
                            },
                        ],
                        "unclear": [],
                        "missing": [],
                    },
                    "unsupported_assumptions": [],
                    "clarification_questions": [],
                    "deliverables": [
                        {
                            "id": "cc-d1",
                            "title": "College mobile app (Android and iOS)",
                            "phase": "Build",
                        }
                    ],
                    "project_brief": {
                        "overview": "College mobile app with events, announcements, academic updates, and notifications.",
                        "objectives": ["Keep students updated"],
                        "confirmed_scope": ["College mobile application", "Notifications"],
                        "unresolved_decisions": [],
                        "acceptance_criteria": [
                            "Users receive notifications via the agreed notification method once confirmed."
                        ],
                    },
                },
                2,
                0,
            ),
            (
                "Scenario D (Northstar Consulting)",
                "Build a 5-page consulting website (home, services, team, insights, contact). We provide all copy, approve final design, and launch June 1.",
                {
                    "requirements": {
                        "confirmed": [
                            {
                                "id": "ns-c1",
                                "title": "Five-page consulting website",
                                "description": "Home, services, team, insights, and contact pages.",
                                "status": "confirmed",
                                "evidence": {"quote": "5-page consulting website"},
                                "reason": "Explicitly stated.",
                                "category": "functional",
                            }
                        ],
                        "unclear": [],
                        "missing": [
                            {
                                "id": "ns-m1",
                                "title": "Hosting and domain configuration",
                                "description": "No hosting or domain details provided.",
                                "status": "missing",
                                "evidence": None,
                                "reason": "Routine launch setup.",
                                "category": "technical",
                            }
                        ],
                    },
                    "unsupported_assumptions": [],
                    "clarification_questions": [
                        {
                            "id": "ns-q1",
                            "question": "Do you already have a domain and hosting provider for launch?",
                            "priority": "low",
                            "related_area": "Hosting and domain configuration",
                        }
                    ],
                    "deliverables": [
                        {
                            "id": "ns-d1",
                            "title": "Five-page consulting website build",
                            "phase": "Build",
                        }
                    ],
                    "project_brief": {
                        "overview": "Five-page consulting website launching June 1.",
                        "objectives": ["Launch the consulting site by June 1"],
                        "confirmed_scope": ["Five-page consulting website"],
                        "unresolved_decisions": ["Hosting and domain configuration"],
                        "acceptance_criteria": [
                            "All five pages are live on the agreed launch date."
                        ],
                    },
                },
                1,
                0,
            ),
        ]

        for label, req_text, payload, exp_confirmed, exp_unclear in scenarios:
            with self.subTest(scenario=label):
                client = _IsolatedFakeClient(
                    lambda *, model, contents, config, p=payload: SimpleNamespace(
                        text=json.dumps(p)
                    )
                )
                with (
                    patch("app.ai.generator.get_settings", return_value=_fake_settings()),
                    patch("app.ai.generator.create_gemini_client", return_value=client),
                ):
                    result = analyze_project_request(req_text)

                self.assertEqual(result.original_request, req_text)
                self.assertEqual(len(result.requirements.confirmed), exp_confirmed)
                self.assertEqual(len(result.requirements.unclear), exp_unclear)
                self.assertEqual(client.close_count, 1)
                if label.startswith("Scenario D"):
                    self.assertEqual(result.clarification_questions[0].priority.value, "low")
                    self.assertIn(
                        "Hosting and domain configuration",
                        result.project_brief.unresolved_decisions,
                    )


class AnalysisEndpointIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.bind(("127.0.0.1", 0))
        cls.port = sock.getsockname()[1]
        sock.close()

        config = uvicorn.Config(app, host="127.0.0.1", port=cls.port, log_level="critical")
        cls.server = uvicorn.Server(config)
        cls.thread = threading.Thread(target=cls.server.run, daemon=True)
        cls.thread.start()

        deadline = time.time() + 10
        while not cls.server.started:
            if time.time() > deadline:
                raise RuntimeError("Ephemeral test server failed to start.")
            time.sleep(0.05)

        cls.base_url = f"http://127.0.0.1:{cls.port}"
        cls.opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.should_exit = True
        cls.thread.join(timeout=5)

    def _request(self, method: str, path: str, body=None, headers=None):
        req_headers = dict(headers or {})
        data = None
        if body is not None:
            data = json.dumps(body).encode("utf-8")
            req_headers.setdefault("Content-Type", "application/json")
        req = urllib.request.Request(
            f"{self.base_url}{path}", data=data, headers=req_headers, method=method
        )
        try:
            with self.opener.open(req, timeout=5) as resp:
                return resp.status, dict(resp.headers), resp.read().decode("utf-8")
        except urllib.error.HTTPError as err:
            try:
                return err.code, dict(err.headers), err.read().decode("utf-8")
            finally:
                err.close()

    def test_health_endpoint(self) -> None:
        status_code, _, text = self._request("GET", "/health")
        self.assertEqual(status_code, 200)
        self.assertEqual(json.loads(text), {"status": "ok"})

    def test_cors_preflight_restricts_credentials_and_methods(self) -> None:
        status_code, headers, _ = self._request(
            "OPTIONS",
            "/api/v1/analyze",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            },
        )
        self.assertEqual(status_code, 200)
        lowered = {k.lower(): v for k, v in headers.items()}
        self.assertEqual(lowered.get("access-control-allow-origin"), "http://localhost:5173")
        self.assertNotEqual(lowered.get("access-control-allow-credentials"), "true")
        self.assertNotIn("DELETE", lowered.get("access-control-allow-methods", ""))

    def test_docs_endpoint(self) -> None:
        status_code, _, text = self._request("GET", "/docs")
        self.assertEqual(status_code, 200)
        self.assertIn("swagger-ui", text.lower())

    def test_analyze_valid_mocked_gemini(self) -> None:
        client = _mock_client_returning(json.dumps(_valid_llm_payload()))
        with (
            patch("app.ai.generator.get_settings", return_value=_fake_settings()),
            patch("app.ai.generator.create_gemini_client", return_value=client),
        ):
            status_code, _, text = self._request(
                "POST",
                "/api/v1/analyze",
                body={"project_request": SAMPLE_REQUEST},
            )
        self.assertEqual(status_code, 200)
        self.assertNotIn(FAKE_SECRET, text)
        parsed = AnalysisResponse.model_validate_json(text)
        self.assertEqual(parsed.original_request, SAMPLE_REQUEST)
        self.assertEqual(len(parsed.requirements.confirmed), 1)
        self.assertEqual(len(parsed.requirements.unclear), 2)
        self.assertEqual(
            parsed.project_brief.confirmed_scope,
            ["Website redesign before Q3 launch"],
        )
        self.assertIn("Claimed mobile app", parsed.project_brief.unresolved_decisions)

    def test_analyze_invalid_inputs_return_422(self) -> None:
        bad_bodies = [
            {"project_request": ""},
            {"project_request": "    \n\t  "},
            {"project_request": "a" * (MIN_PROJECT_REQUEST_LENGTH - 1)},
            {"project_request": "x" * (MAX_PROJECT_REQUEST_LENGTH + 1)},
            {},
            {"project_request": SAMPLE_REQUEST, "extra": "nope"},
        ]
        for body in bad_bodies:
            with self.subTest(body=body):
                status_code, _, _ = self._request("POST", "/api/v1/analyze", body=body)
                self.assertEqual(status_code, 422)

    def test_analyze_error_status_mapping_never_leaks_secret(self) -> None:
        cases = [
            (LLMConfigurationError(f"bad key {FAKE_SECRET}"), 503),
            (LLMRateLimitError(f"quota {FAKE_SECRET}"), 429),
            (LLMTimeoutError(f"timeout {FAKE_SECRET}"), 504),
            (LLMResponseValidationError(f"bad json {FAKE_SECRET}"), 502),
            (LLMProviderError(f"auth {FAKE_SECRET}", status_code=401), 502),
            (LLMProviderError(f"model missing {FAKE_SECRET}", status_code=404), 502),
            (RuntimeError(f"boom {FAKE_SECRET}"), 500),
        ]
        for exc, expected_status in cases:
            with (
                self.subTest(exc=type(exc).__name__, status=expected_status),
                patch("app.api.analyze.analyze_project_request", side_effect=exc),
                patch.object(logging.getLogger("app.api.analyze"), "exception"),
            ):
                status_code, _, text = self._request(
                    "POST",
                    "/api/v1/analyze",
                    body={"project_request": SAMPLE_REQUEST},
                )
                self.assertEqual(status_code, expected_status)
                self.assertNotIn(FAKE_SECRET, text)

    def test_schema_contract_request_validator(self) -> None:
        req = AnalysisRequest(project_request="a" * MIN_PROJECT_REQUEST_LENGTH)
        self.assertEqual(len(req.project_request), MIN_PROJECT_REQUEST_LENGTH)

    def test_sequential_distinct_requests_do_not_mix(self) -> None:
        clients: list[_IsolatedFakeClient] = []

        def _handler(*, model: str, contents: str, config) -> SimpleNamespace:
            if REQUEST_A in contents:
                return SimpleNamespace(text=json.dumps(_bakery_payload()))
            if REQUEST_B in contents:
                return SimpleNamespace(text=json.dumps(_fitness_payload()))
            raise AssertionError(f"Unexpected prompt contents: {contents}")

        def _factory(*, api_key: str, timeout_ms: int) -> _IsolatedFakeClient:
            client = _IsolatedFakeClient(_handler)
            clients.append(client)
            return client

        with (
            patch("app.ai.generator.get_settings", return_value=_fake_settings()),
            patch("app.ai.generator.create_gemini_client", side_effect=_factory),
        ):
            status_a, _, text_a = self._request(
                "POST", "/api/v1/analyze", body={"project_request": REQUEST_A}
            )
            status_b, _, text_b = self._request(
                "POST", "/api/v1/analyze", body={"project_request": REQUEST_B}
            )

        self.assertEqual(status_a, 200)
        self.assertEqual(status_b, 200)
        parsed_a = AnalysisResponse.model_validate_json(text_a)
        parsed_b = AnalysisResponse.model_validate_json(text_b)

        self.assertEqual(parsed_a.original_request, REQUEST_A)
        self.assertEqual(
            [r.title for r in parsed_a.requirements.confirmed],
            ["Cake browsing and custom order inquiries"],
        )
        self.assertEqual(
            parsed_a.project_brief.confirmed_scope,
            ["Cake browsing and custom order inquiries"],
        )
        self.assertIn("bakery", parsed_a.project_brief.overview.lower())
        self.assertNotIn("fitness", text_a.lower())

        self.assertEqual(parsed_b.original_request, REQUEST_B)
        self.assertEqual(
            [r.title for r in parsed_b.requirements.confirmed],
            ["Workout logging and goal reminders"],
        )
        self.assertEqual(
            parsed_b.project_brief.confirmed_scope,
            ["Workout logging and goal reminders"],
        )
        self.assertIn("fitness", parsed_b.project_brief.overview.lower())
        self.assertNotIn("bakery", text_b.lower())

        self.assertEqual(len(clients), 2)
        self.assertIsNot(clients[0], clients[1])
        self.assertEqual(len(clients[0].captured_contents), 1)
        self.assertEqual(len(clients[1].captured_contents), 1)
        self.assertIn(REQUEST_A, clients[0].captured_contents[0])
        self.assertIn(REQUEST_B, clients[1].captured_contents[0])
        self.assertTrue(all(c.close_count == 1 for c in clients))

    def test_concurrent_requests_out_of_order_no_mixing(self) -> None:
        lock = threading.Lock()
        clients: list[_IsolatedFakeClient] = []
        completion_order: list[str] = []
        a_started = threading.Event()
        b_finished = threading.Event()

        def _handler(*, model: str, contents: str, config) -> SimpleNamespace:
            if REQUEST_A in contents:
                a_started.set()
                if not b_finished.wait(timeout=5):
                    raise RuntimeError("Timed out waiting for request B to finish.")
                with lock:
                    completion_order.append("A")
                return SimpleNamespace(text=json.dumps(_bakery_payload()))
            if REQUEST_B in contents:
                if not a_started.wait(timeout=5):
                    raise RuntimeError("Timed out waiting for request A to start.")
                try:
                    with lock:
                        completion_order.append("B")
                    return SimpleNamespace(text=json.dumps(_fitness_payload()))
                finally:
                    b_finished.set()
            raise AssertionError(f"Unexpected prompt contents: {contents}")

        def _factory(*, api_key: str, timeout_ms: int) -> _IsolatedFakeClient:
            client = _IsolatedFakeClient(_handler)
            with lock:
                clients.append(client)
            return client

        def _post_in_thread(payload_text: str) -> tuple[int, str]:
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            req = urllib.request.Request(
                f"{self.base_url}/api/v1/analyze",
                data=json.dumps({"project_request": payload_text}).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with opener.open(req, timeout=10) as resp:
                return resp.status, resp.read().decode("utf-8")

        with (
            patch("app.ai.generator.get_settings", return_value=_fake_settings()),
            patch("app.ai.generator.create_gemini_client", side_effect=_factory),
            ThreadPoolExecutor(max_workers=2) as executor,
        ):
            future_a = executor.submit(_post_in_thread, REQUEST_A)
            future_b = executor.submit(_post_in_thread, REQUEST_B)
            status_a, text_a = future_a.result(timeout=10)
            status_b, text_b = future_b.result(timeout=10)

        self.assertEqual(status_a, 200)
        self.assertEqual(status_b, 200)
        self.assertEqual(completion_order, ["B", "A"])

        parsed_a = AnalysisResponse.model_validate_json(text_a)
        parsed_b = AnalysisResponse.model_validate_json(text_b)

        self.assertEqual(parsed_a.original_request, REQUEST_A)
        self.assertEqual(
            [r.title for r in parsed_a.requirements.confirmed],
            ["Cake browsing and custom order inquiries"],
        )
        self.assertEqual(
            parsed_a.project_brief.confirmed_scope,
            ["Cake browsing and custom order inquiries"],
        )
        self.assertNotIn("fitness", text_a.lower())

        self.assertEqual(parsed_b.original_request, REQUEST_B)
        self.assertEqual(
            [r.title for r in parsed_b.requirements.confirmed],
            ["Workout logging and goal reminders"],
        )
        self.assertEqual(
            parsed_b.project_brief.confirmed_scope,
            ["Workout logging and goal reminders"],
        )
        self.assertNotIn("bakery", text_b.lower())

        self.assertEqual(len(clients), 2)
        self.assertIsNot(clients[0], clients[1])
        self.assertTrue(all(c.close_count == 1 for c in clients))
        captured_prompts = [c.captured_contents[0] for c in clients]
        self.assertTrue(any(REQUEST_A in p for p in captured_prompts))
        self.assertTrue(any(REQUEST_B in p for p in captured_prompts))

    def test_failed_request_does_not_leak_previous_result(self) -> None:
        clients: list[_IsolatedFakeClient] = []

        def _handler(*, model: str, contents: str, config) -> SimpleNamespace:
            if REQUEST_A in contents:
                return SimpleNamespace(text=json.dumps(_bakery_payload()))
            if REQUEST_B in contents:
                raise _make_api_error(503, f"provider unavailable {FAKE_SECRET}")
            if REQUEST_C in contents:
                return SimpleNamespace(text=json.dumps(_architect_payload()))
            raise AssertionError(f"Unexpected prompt contents: {contents}")

        def _factory(*, api_key: str, timeout_ms: int) -> _IsolatedFakeClient:
            client = _IsolatedFakeClient(_handler)
            clients.append(client)
            return client

        with (
            patch("app.ai.generator.get_settings", return_value=_fake_settings()),
            patch("app.ai.generator.create_gemini_client", side_effect=_factory),
        ):
            status_a, _, text_a = self._request(
                "POST", "/api/v1/analyze", body={"project_request": REQUEST_A}
            )
            status_b, _, text_b = self._request(
                "POST", "/api/v1/analyze", body={"project_request": REQUEST_B}
            )
            status_c, _, text_c = self._request(
                "POST", "/api/v1/analyze", body={"project_request": REQUEST_C}
            )

        self.assertEqual(status_a, 200)
        parsed_a = AnalysisResponse.model_validate_json(text_a)
        self.assertEqual(parsed_a.original_request, REQUEST_A)

        self.assertEqual(status_b, 502)
        self.assertNotIn(FAKE_SECRET, text_b)
        self.assertNotIn("bakery", text_b.lower())
        self.assertNotIn("architect", text_b.lower())

        self.assertEqual(status_c, 200)
        parsed_c = AnalysisResponse.model_validate_json(text_c)
        self.assertEqual(parsed_c.original_request, REQUEST_C)
        self.assertEqual(
            [r.title for r in parsed_c.requirements.confirmed],
            ["Residential project portfolio and contact details"],
        )
        self.assertEqual(
            parsed_c.project_brief.confirmed_scope,
            ["Residential project portfolio and contact details"],
        )
        self.assertNotIn("bakery", text_c.lower())
        self.assertNotIn("fitness", text_c.lower())

        self.assertEqual(len(clients), 3)
        self.assertEqual(len({id(c) for c in clients}), 3)
        self.assertTrue(all(c.close_count == 1 for c in clients))


class SettingsRuntimeLoadingTests(unittest.TestCase):
    def test_get_settings_reads_live_os_environ_and_strips_quotes(self) -> None:
        from app.config import get_settings

        env_override = {
            "LLM_API_KEY": ' "fake-live-key-value-999" ',
            "LLM_MODEL": " 'gemini-2.5-flash' ",
            "FRONTEND_ORIGIN": ' "https://briefready-zeta-eight.vercel.app/" ',
            "LLM_TIMEOUT_SECONDS": "",
        }
        with patch.dict("os.environ", env_override, clear=False):
            loaded = get_settings()

        self.assertEqual(loaded.llm_api_key, "fake-live-key-value-999")
        self.assertEqual(loaded.llm_model, "gemini-2.5-flash")
        self.assertEqual(loaded.frontend_origin, "https://briefready-zeta-eight.vercel.app")
        self.assertEqual(loaded.llm_timeout_seconds, 45)

    def test_get_settings_reflects_updated_env_without_stale_cache(self) -> None:
        from app.config import get_settings

        with patch.dict(
            "os.environ",
            {"LLM_MODEL": "gemini-2.5-flash", "FRONTEND_ORIGIN": "https://one.example.com"},
            clear=False,
        ):
            first = get_settings()

        with patch.dict(
            "os.environ",
            {"LLM_MODEL": "gemini-2.5-pro", "FRONTEND_ORIGIN": "https://two.example.com"},
            clear=False,
        ):
            second = get_settings()

        self.assertEqual(first.llm_model, "gemini-2.5-flash")
        self.assertEqual(first.frontend_origin, "https://one.example.com")
        self.assertEqual(second.llm_model, "gemini-2.5-pro")
        self.assertEqual(second.frontend_origin, "https://two.example.com")


if __name__ == "__main__":
    unittest.main(verbosity=2)
