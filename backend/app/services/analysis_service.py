"""Stateless orchestration service for analyzing client project requests."""

from app.ai import generate_analysis
from app.schemas import AnalysisResponse
from app.validators import normalize_assumption_warnings, validate_and_reconcile_analysis


def analyze_project_request(project_request: str) -> AnalysisResponse:
    """Run the Gemini analysis pipeline, verify evidence, enforce traceability, and respond.

    - Completely stateless (no persistence or request history).
    - Keeps `unsupported_assumptions` separate from requirements and phrased as explicit warnings.
    - Ensures demoted confirmed requirements never remain in `project_brief.confirmed_scope`.
    - Ensures every `unclear` and `missing` requirement remains traceable in
      `project_brief.unresolved_decisions`.
    - Deduplicates identical clarification questions without inventing questions.
    - Always echoes the exact submitted `project_request` as `original_request`.
    """
    llm_output = generate_analysis(project_request)

    verified_requirements, reconciled_brief, unique_questions = validate_and_reconcile_analysis(
        llm_output.requirements,
        llm_output.project_brief,
        project_request,
        llm_output.clarification_questions,
    )
    warning_assumptions = normalize_assumption_warnings(llm_output.unsupported_assumptions)

    return AnalysisResponse(
        original_request=project_request,
        requirements=verified_requirements,
        unsupported_assumptions=warning_assumptions,
        clarification_questions=unique_questions,
        deliverables=llm_output.deliverables,
        project_brief=reconciled_brief,
    )
