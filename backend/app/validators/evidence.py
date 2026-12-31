"""Exact substring evidence verification and deterministic traceability reconciliation.

Strict policy:
- Exact character-for-character substring matching only (no normalization).
- Missing or unverified quotes are never fabricated; `evidence` is set to `None`.
- A `confirmed` requirement whose quote cannot be verified is demoted to `unclear`
  with an explicit explanation appended to `reason`.
- When any `confirmed` requirement is demoted (or when no `confirmed` requirements
  remain), `project_brief.confirmed_scope` is reconciled deterministically from
  the verified `requirements.confirmed` item titles so demoted items (even if
  paraphrased by the model) can never remain listed as confirmed scope.
- Every `unclear` and `missing` requirement (including demoted items) MUST remain
  represented in `project_brief.unresolved_decisions`. Missing entries are
  appended verbatim using the requirement's title (no invented prose, no raw IDs).
- Duplicate clarification questions (matching normalized text) are removed while
  preserving original IDs and metadata on the first occurrence.
- Every `unclear` requirement without a matching clarification question and without
  an explicit no-question explanation receives a concise, honest traceability note
  in its `reason` (no fabricated questions are invented).
- `unsupported_assumptions` are never modified or mixed into requirements.
"""

import re

from app.schemas import (
    AssumptionItem,
    ClarificationQuestion,
    ProjectBrief,
    RequirementItem,
    RequirementsBreakdown,
    RequirementStatus,
)

ASSUMPTION_WARNING_PREFIX = "Do not assume:"

UNVERIFIED_CONFIRMED_NOTE = (
    "Demoted from confirmed to unclear: cited evidence quote was not found verbatim "
    "in the original request."
)
MISSING_CONFIRMED_EVIDENCE_NOTE = (
    "Demoted from confirmed to unclear: no verbatim evidence quote was provided."
)
UNVERIFIED_UNCLEAR_NOTE = (
    "Cited evidence quote was removed because it was not found verbatim "
    "in the original request."
)
UNCLEAR_WITHOUT_EVIDENCE_NOTE = (
    "Review required: marked unclear without a verbatim client quote; "
    "confirm whether this topic was mentioned or should be classified as missing."
)
MISSING_EVIDENCE_NOTE = (
    "Cited evidence quote was removed because missing-information items must not carry "
    "supporting quotes."
)
NO_QUESTION_TRACEABILITY_NOTE = (
    "No clarification question was generated for this unclear requirement; "
    "confirm whether a question is unnecessary or add one before kickoff."
)
UNVERIFIED_NUMERIC_DESCRIPTION_NOTE = (
    "Review required: description includes specific numeric or timeline values "
    "not present verbatim in the cited evidence quote."
)

# Conservative numeric-commitment pattern: captures standalone numbers, currency,
# percentages, scores (e.g. 95+), and durations/units (e.g. 30 days, 2.5s, 500ms)
# while ignoring alphanumeric identifiers/versions embedded in words (e.g. OAuth2, v2, Q3, 2FA).
_NUMERIC_COMMITMENT_PATTERN = re.compile(
    r"(?<![A-Za-z0-9_.])(?:\$|€|£|₹)?(\d+(?:,\d{3})*(?:\.\d+)?)"
    r"(?:\s*(?:%|ms|s|sec|secs|second|seconds|min|mins|minute|minutes|hr|hrs|hour|hours|"
    r"day|days|week|weeks|month|months|year|years|px|\+))?"
    r"(?![A-Za-z0-9_])",
    re.IGNORECASE,
)

_STOP_WORDS = frozenset(
    {
        "about",
        "also",
        "been",
        "clear",
        "client",
        "could",
        "detail",
        "details",
        "does",
        "from",
        "have",
        "into",
        "item",
        "items",
        "less",
        "like",
        "missing",
        "more",
        "must",
        "need",
        "needs",
        "only",
        "over",
        "project",
        "request",
        "requirement",
        "requirements",
        "should",
        "some",
        "such",
        "that",
        "their",
        "them",
        "then",
        "there",
        "these",
        "they",
        "this",
        "unclear",
        "want",
        "website",
        "what",
        "when",
        "where",
        "which",
        "while",
        "will",
        "with",
        "would",
        "your",
    }
)

_EXPLICIT_NO_QUESTION_PATTERNS = (
    "no clarification question",
    "no question needed",
    "no question required",
    "question is unnecessary",
    "question unnecessary",
    "question not needed",
    "question not required",
)


def _append_reason(existing: str | None, note: str) -> str:
    if not existing or not existing.strip():
        return note
    stripped = existing.strip()
    if note in stripped:
        return stripped
    return f"{stripped} {note}"


def _has_exact_evidence(item: RequirementItem, original_request: str) -> bool:
    if item.evidence is None:
        return False
    quote = item.evidence.quote
    if not quote or not quote.strip():
        return False
    return quote in original_request


def _normalize_whitespace_lower(text: str) -> str:
    return re.sub(r"\s+", " ", text.strip()).lower()


def _title_present_in_decisions(title: str, decisions: list[str]) -> bool:
    norm_title = _normalize_whitespace_lower(title)
    if not norm_title:
        return True
    pattern = re.compile(rf"(?<!\w){re.escape(norm_title)}(?!\w)")
    for entry in decisions:
        norm_entry = _normalize_whitespace_lower(entry)
        if norm_entry == norm_title or pattern.search(norm_entry):
            return True
    return False


def _extract_meaningful_tokens(text: str) -> set[str]:
    tokens = re.findall(r"[a-z0-9]+", text.lower())
    return {t for t in tokens if len(t) >= 4 and t not in _STOP_WORDS}


def _has_explicit_no_question_reason(reason: str | None) -> bool:
    if not reason:
        return False
    lowered = reason.lower()
    return any(phrase in lowered for phrase in _EXPLICIT_NO_QUESTION_PATTERNS)


def _has_related_question(
    item: RequirementItem,
    questions: list[ClarificationQuestion],
) -> bool:
    title_tokens = _extract_meaningful_tokens(item.title)
    if not title_tokens:
        return False

    for q in questions:
        combined = " ".join(
            part for part in (q.question, q.related_area or "", q.context or "") if part
        )
        lowered = combined.lower()
        for token in title_tokens:
            if token in lowered:
                return True
    return False


def deduplicate_clarification_questions(
    questions: list[ClarificationQuestion],
) -> list[ClarificationQuestion]:
    """Remove duplicate clarification questions by normalized text, preserving first ID."""
    seen: set[str] = set()
    unique: list[ClarificationQuestion] = []
    for q in questions:
        key = _normalize_whitespace_lower(q.question)
        if key in seen:
            continue
        seen.add(key)
        unique.append(q)
    return unique


def _extract_numeric_tokens(text: str) -> set[str]:
    """Return normalized numeric values (commas stripped) that may express commitments."""
    return {match.group(1).replace(",", "") for match in _NUMERIC_COMMITMENT_PATTERN.finditer(text)}


def check_numeric_commitments(item: RequirementItem) -> RequirementItem:
    """Flag confirmed descriptions introducing numbers absent from their exact evidence quote.

    Does NOT rewrite `description`, fabricate evidence, or demote the requirement.
    Appends a reviewer warning to `reason` without duplicating it on repeated runs.
    """
    if item.status is not RequirementStatus.CONFIRMED or item.evidence is None:
        return item

    desc_numbers = _extract_numeric_tokens(item.description)
    if not desc_numbers:
        return item

    quote_numbers = _extract_numeric_tokens(item.evidence.quote)
    ungrounded = desc_numbers - quote_numbers
    if not ungrounded:
        return item

    return item.model_copy(
        update={
            "reason": _append_reason(item.reason, UNVERIFIED_NUMERIC_DESCRIPTION_NOTE),
        }
    )


def _validate_requirements_with_demotions(
    requirements: RequirementsBreakdown,
    original_request: str,
) -> tuple[RequirementsBreakdown, list[RequirementItem]]:
    confirmed: list[RequirementItem] = []
    unclear: list[RequirementItem] = []
    missing: list[RequirementItem] = []
    demoted: list[RequirementItem] = []

    for item in requirements.confirmed:
        if _has_exact_evidence(item, original_request):
            confirmed.append(check_numeric_commitments(item))
        else:
            note = (
                MISSING_CONFIRMED_EVIDENCE_NOTE
                if item.evidence is None
                else UNVERIFIED_CONFIRMED_NOTE
            )
            demoted_item = item.model_copy(
                update={
                    "status": RequirementStatus.UNCLEAR,
                    "evidence": None,
                    "reason": _append_reason(item.reason, note),
                }
            )
            demoted.append(demoted_item)
            unclear.append(demoted_item)

    for item in requirements.unclear:
        if item.evidence is None:
            is_previously_demoted = (
                item.reason is not None
                and (
                    UNVERIFIED_CONFIRMED_NOTE in item.reason
                    or MISSING_CONFIRMED_EVIDENCE_NOTE in item.reason
                )
            )
            if is_previously_demoted:
                unclear.append(item)
            else:
                unclear.append(
                    item.model_copy(
                        update={
                            "reason": _append_reason(item.reason, UNCLEAR_WITHOUT_EVIDENCE_NOTE),
                        }
                    )
                )
        elif _has_exact_evidence(item, original_request):
            unclear.append(item)
        else:
            unclear.append(
                item.model_copy(
                    update={
                        "evidence": None,
                        "reason": _append_reason(item.reason, UNVERIFIED_UNCLEAR_NOTE),
                    }
                )
            )

    for item in requirements.missing:
        if item.evidence is None:
            missing.append(item)
        else:
            missing.append(
                item.model_copy(
                    update={
                        "evidence": None,
                        "reason": _append_reason(item.reason, MISSING_EVIDENCE_NOTE),
                    }
                )
            )

    return RequirementsBreakdown(confirmed=confirmed, unclear=unclear, missing=missing), demoted


def validate_requirements_evidence(
    requirements: RequirementsBreakdown,
    original_request: str,
) -> RequirementsBreakdown:
    """Verify every requirement's evidence quote using exact substring matching only."""
    verified, _ = _validate_requirements_with_demotions(requirements, original_request)
    return verified


def reconcile_project_brief(
    project_brief: ProjectBrief,
    verified_requirements: RequirementsBreakdown,
    demoted_items: list[RequirementItem],
) -> ProjectBrief:
    """Keep `project_brief` consistent with confirmed, unclear, and missing requirements.

    - Confirmed scope:
      - If any confirmed requirement was demoted, `confirmed_scope` is rebuilt
        exclusively from remaining verified `requirements.confirmed` titles.
      - If zero confirmed requirements remain (even without demotions),
        `confirmed_scope` is cleared to `[]`.
    - Unresolved decisions:
      - Every `unclear` requirement (including demoted items) and every `missing`
        requirement must be represented. Any item whose title is not already
        present is appended verbatim (no invented prose, no raw IDs).
    """
    confirmed_scope = project_brief.confirmed_scope
    if demoted_items:
        confirmed_scope = [item.title for item in verified_requirements.confirmed]
    elif not verified_requirements.confirmed and confirmed_scope:
        confirmed_scope = []

    unresolved = list(project_brief.unresolved_decisions)
    unresolved_changed = False
    for item in (*verified_requirements.unclear, *verified_requirements.missing):
        if not _title_present_in_decisions(item.title, unresolved):
            unresolved.append(item.title)
            unresolved_changed = True

    if confirmed_scope is project_brief.confirmed_scope and not unresolved_changed:
        return project_brief

    return project_brief.model_copy(
        update={
            "confirmed_scope": confirmed_scope,
            "unresolved_decisions": unresolved,
        }
    )


def _annotate_unclear_question_traceability(
    verified_requirements: RequirementsBreakdown,
    questions: list[ClarificationQuestion],
) -> RequirementsBreakdown:
    """Ensure every unclear requirement maps to a question or an explicit reason."""
    updated_unclear: list[RequirementItem] = []
    changed = False

    for item in verified_requirements.unclear:
        if _has_related_question(item, questions) or _has_explicit_no_question_reason(item.reason):
            updated_unclear.append(item)
        else:
            updated_unclear.append(
                item.model_copy(
                    update={"reason": _append_reason(item.reason, NO_QUESTION_TRACEABILITY_NOTE)}
                )
            )
            changed = True

    if not changed:
        return verified_requirements

    return RequirementsBreakdown(
        confirmed=verified_requirements.confirmed,
        unclear=updated_unclear,
        missing=verified_requirements.missing,
    )


def normalize_assumption_warnings(
    assumptions: list[AssumptionItem],
) -> list[AssumptionItem]:
    """Ensure every unsupported assumption reads unmistakably as a warning.

    Preserves the original ID, risk, basis, and impact verbatim. Does not invent
    new assumptions or convert warnings into requirements.
    """
    normalized: list[AssumptionItem] = []
    for item in assumptions:
        trimmed = item.statement.strip()
        if trimmed.lower().startswith(ASSUMPTION_WARNING_PREFIX.lower()):
            normalized.append(item)
        else:
            normalized.append(
                item.model_copy(update={"statement": f"{ASSUMPTION_WARNING_PREFIX} {trimmed}"})
            )
    return normalized


def validate_and_reconcile_analysis(
    requirements: RequirementsBreakdown,
    project_brief: ProjectBrief,
    original_request: str,
    clarification_questions: list[ClarificationQuestion] | None = None,
) -> tuple[RequirementsBreakdown, ProjectBrief, list[ClarificationQuestion]]:
    """Validate evidence, deduplicate questions, and enforce brief/question traceability."""
    verified_requirements, demoted_items = _validate_requirements_with_demotions(
        requirements,
        original_request,
    )

    unique_questions = deduplicate_clarification_questions(clarification_questions or [])

    if clarification_questions is not None:
        verified_requirements = _annotate_unclear_question_traceability(
            verified_requirements,
            unique_questions,
        )

    reconciled_brief = reconcile_project_brief(
        project_brief,
        verified_requirements,
        demoted_items,
    )
    return verified_requirements, reconciled_brief, unique_questions
