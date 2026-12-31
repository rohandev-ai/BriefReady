"""Pydantic request and response schemas matching frontend/src/types/analysis.ts."""

from enum import Enum

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

MIN_PROJECT_REQUEST_LENGTH = 20
MAX_PROJECT_REQUEST_LENGTH = 5000


class RequirementStatus(str, Enum):
    CONFIRMED = "confirmed"
    UNCLEAR = "unclear"
    MISSING = "missing"


class PriorityLevel(str, Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class RequirementCategory(str, Enum):
    FUNCTIONAL = "functional"
    TECHNICAL = "technical"
    DESIGN = "design"
    CONTENT = "content"
    TIMELINE = "timeline"
    BUDGET = "budget"
    INTEGRATION = "integration"
    COMPLIANCE = "compliance"
    GENERAL = "general"


class AnalysisRequest(BaseModel):
    """Incoming payload containing the client's original project request text."""

    model_config = ConfigDict(extra="forbid")

    project_request: str = Field(
        ...,
        min_length=1,
        max_length=MAX_PROJECT_REQUEST_LENGTH,
        description="Original client email, message, or project request text to analyze.",
    )

    @field_validator("project_request", mode="after")
    @classmethod
    def validate_project_request_content(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("project_request must not be empty or whitespace-only.")
        if len(trimmed) < MIN_PROJECT_REQUEST_LENGTH:
            raise ValueError(
                f"project_request must contain at least {MIN_PROJECT_REQUEST_LENGTH} "
                "characters (excluding leading and trailing whitespace)."
            )
        return value


class RequirementEvidence(BaseModel):
    """Quoted excerpt from original_request supporting a requirement classification."""

    model_config = ConfigDict(extra="forbid")

    quote: str = Field(
        ...,
        min_length=1,
        description=(
            "Smallest exact, contiguous character-for-character verbatim substring from "
            "original_request that supports this specific requirement. Preserve original "
            "capitalization, punctuation, quotation marks, and spelling; never paraphrase "
            "or join separate clauses with ellipses (...)."
        ),
    )
    source: str | None = Field(
        default=None,
        description="Optional location or source reference within the request.",
    )


class RequirementItem(BaseModel):
    """Single requirement or scoping gap extracted from the client request."""

    model_config = ConfigDict(extra="forbid")

    id: str = Field(..., min_length=1, description="Unique identifier for the item.")
    title: str = Field(
        ...,
        min_length=1,
        description=(
            "Short, faithful title reflecting only what the client stated or what is missing. "
            "Do not add unstated features, qualities, numbers, or deadlines."
        ),
    )
    description: str = Field(
        ...,
        min_length=1,
        description=(
            "Faithful restatement strictly bounded by the supporting evidence quote (or the "
            "missing topic). Do NOT add qualities/adjectives, decompose broad terms into implied "
            "confirmed features, or invent dates, durations, scores, budgets, or technologies."
        ),
    )
    status: RequirementStatus = Field(
        ...,
        description="Classification status: confirmed, unclear, or missing.",
    )
    evidence: RequirementEvidence | None = Field(
        ...,
        description="Supporting quotation from original_request, or null if absent.",
    )
    reason: str | None = Field(
        ...,
        description="Explanation for why the item received its classification, or null.",
    )
    category: RequirementCategory | None = Field(
        default=None,
        description="Optional category tag for grouping and display.",
    )


class RequirementsBreakdown(BaseModel):
    """Requirements grouped by classification status."""

    model_config = ConfigDict(extra="forbid")

    confirmed: list[RequirementItem] = Field(
        ...,
        description=(
            "Capabilities, features, constraints, or decisions explicitly requested or specified "
            "by the client — even if implementation details remain unresolved."
        ),
    )
    unclear: list[RequirementItem] = Field(
        ...,
        description=(
            "Topics, features, capabilities, or decisions MENTIONED by the client whose details, "
            "behaviour, preferences, or criteria are undefined. Retain verbatim evidence.quote."
        ),
    )
    missing: list[RequirementItem] = Field(
        ...,
        description=(
            "Relevant topics or features NOT mentioned at all by the client. "
            "Always set evidence to null; do not invent speculative missing features."
        ),
    )

    @model_validator(mode="after")
    def validate_group_statuses(self) -> "RequirementsBreakdown":
        expected_groups = (
            ("confirmed", self.confirmed, RequirementStatus.CONFIRMED),
            ("unclear", self.unclear, RequirementStatus.UNCLEAR),
            ("missing", self.missing, RequirementStatus.MISSING),
        )
        for group_name, items, expected_status in expected_groups:
            for item in items:
                if item.status is not expected_status:
                    raise ValueError(
                        f"Item '{item.id}' in requirements.{group_name} has status "
                        f"'{item.status.value}', expected '{expected_status.value}'."
                    )
        return self


class AssumptionItem(BaseModel):
    """Warning about an unconfirmed assumption, kept separate from requirements."""

    model_config = ConfigDict(extra="forbid")

    id: str = Field(..., min_length=1, description="Unique identifier for the assumption.")
    statement: str = Field(
        ...,
        min_length=1,
        description=(
            "Explicit warning about an unconfirmed assumption — NOT a confirmed requirement, "
            "factual prediction, promised feature, or agreed timeline/budget. "
            "Format as: 'Do not assume: [unconfirmed feature or decision].'"
        ),
    )
    risk: PriorityLevel = Field(..., description="Risk level if the assumption proves wrong.")
    basis: str | None = Field(
        default=None,
        description="Explains the ambiguity or why this item must not be treated as confirmed.",
    )
    impact: str | None = Field(
        default=None,
        description="Potential consequence if mistakenly treated as confirmed scope.",
    )


class ClarificationQuestion(BaseModel):
    """Client-friendly follow-up question for an important unresolved decision.

    Use concise, plain language without unnecessary technical jargon. Do not ask
    for information already provided, unrequested features, or duplicates.
    """

    model_config = ConfigDict(extra="forbid")

    id: str = Field(..., min_length=1, description="Unique identifier for the question.")
    question: str = Field(
        ...,
        min_length=1,
        description=(
            "Specific, concise question in plain language understandable by a non-technical "
            "client. Must address a genuinely important unresolved decision relevant to this "
            "request — never ask about already-provided info or unrequested features."
        ),
    )
    priority: PriorityLevel = Field(
        ...,
        description=(
            "Priority level: 'high' for core scope, budget, timeline, functional decisions, "
            "payment/delivery rules, or asset/approval blockers preventing reliable scoping "
            "or kickoff; 'medium' for operational or handoff details affecting effort without "
            "blocking initial scoping; 'low' for routine technical/launch setup finalizable "
            "during implementation (such as hosting/domain configuration, unless migration, "
            "compliance, or existing-infrastructure constraints make it medium or high)."
        ),
    )
    related_area: str | None = Field(
        default=None,
        description="Optional domain or scoping area related to the question.",
    )
    context: str | None = Field(
        default=None,
        description=(
            "Short plain-language note explaining how this decision affects scope, cost, "
            "implementation, or delivery."
        ),
    )


class DeliverableItem(BaseModel):
    """Practical deliverable grounded primarily in confirmed requirements.

    Group around distinct client-facing capabilities or phases that can be independently
    reviewed or handed off — avoid both one overly broad umbrella deliverable and
    excessive micro-deliverables; keep simple projects concise. Do not turn every
    missing requirement into a deliverable or present unconfirmed features or conditional
    work as agreed commitments; mark items depending on unresolved decisions as
    proposed or conditional. Only describe assets as client-provided when explicitly confirmed;
    otherwise use conditional wording for unresolved asset responsibility.
    """

    model_config = ConfigDict(extra="forbid")

    id: str = Field(..., min_length=1, description="Unique identifier for the deliverable.")
    title: str = Field(
        ...,
        min_length=1,
        description=(
            "Short, understandable deliverable title grounded in confirmed requirements. "
            "Mark clearly as proposed or conditional if dependent on unresolved decisions."
        ),
    )
    description: str | None = Field(
        default=None,
        description=(
            "Optional plain-language description. Do not present unconfirmed features as "
            "agreed commitments. Only describe copy, photographs, or media as client-provided, "
            "supplied, or ready when explicitly confirmed; otherwise use conditional wording "
            "that reflects unresolved asset responsibility."
        ),
    )
    phase: str | None = Field(
        default=None,
        description="Optional project phase label (e.g., Discovery, Design, Build, Launch).",
    )
    depends_on: list[str] | None = Field(
        default=None,
        description=(
            "Optional concise, human-readable prerequisite labels. "
            "Never include raw internal IDs (e.g., DEL-002, REQ-001, q-1)."
        ),
    )


class ProjectBrief(BaseModel):
    """Structured project brief draft organized for stakeholder review."""

    model_config = ConfigDict(extra="forbid")

    overview: str = Field(
        ...,
        min_length=1,
        description=(
            "Concise high-level summary grounded strictly in the client request. "
            "Do not add unstated qualities, implied features, or invented deadlines."
        ),
    )
    objectives: list[str] = Field(
        ...,
        description="Primary project objectives stated or directly supported by the client request.",
    )
    confirmed_scope: list[str] = Field(
        ...,
        description=(
            "ONLY scope items explicitly supported by requirements.confirmed. "
            "Do not expand umbrella terms into implied unconfirmed sub-features."
        ),
    )
    unresolved_decisions: list[str] = Field(
        ...,
        description="Open decisions requiring client clarification.",
    )
    acceptance_criteria: list[str] = Field(
        ...,
        description=(
            "Proposed acceptance criteria — requires client confirmation. "
            "Suggested ways to evaluate the project; not approved client "
            "commitments unless explicitly confirmed. Keep criteria observable and "
            "at the same abstraction level as the client's requirement — do not assume "
            "push/in-app notifications when only notifications are requested, or "
            "form submission/email routing when only a contact page is requested."
        ),
    )


class AnalysisResponse(BaseModel):
    """Canonical structured analysis response matching frontend/src/types/analysis.ts."""

    model_config = ConfigDict(extra="forbid")

    original_request: str = Field(
        ...,
        min_length=1,
        description="The original client request text that was analyzed.",
    )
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
