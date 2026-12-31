"""Deterministic unit tests for exact-substring evidence validation."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.schemas import (
    AssumptionItem,
    ClarificationQuestion,
    PriorityLevel,
    ProjectBrief,
    RequirementCategory,
    RequirementEvidence,
    RequirementItem,
    RequirementsBreakdown,
    RequirementStatus,
)
from app.validators import (
    ASSUMPTION_WARNING_PREFIX,
    MISSING_CONFIRMED_EVIDENCE_NOTE,
    MISSING_EVIDENCE_NOTE,
    NO_QUESTION_TRACEABILITY_NOTE,
    UNCLEAR_WITHOUT_EVIDENCE_NOTE,
    UNVERIFIED_CONFIRMED_NOTE,
    UNVERIFIED_NUMERIC_DESCRIPTION_NOTE,
    UNVERIFIED_UNCLEAR_NOTE,
    check_numeric_commitments,
    deduplicate_clarification_questions,
    normalize_assumption_warnings,
    validate_and_reconcile_analysis,
    validate_requirements_evidence,
)

SAMPLE_REQUEST = (
    "We need a redesigned website before Q3 launch. "
    "It should feel modern and allow clients to pay a deposit online."
)


class EvidenceValidatorTests(unittest.TestCase):
    def test_exact_substring_passes_unchanged(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="req-1",
                    title="Q3 website redesign",
                    description="Redesign the website before Q3.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="redesigned website before Q3 launch."),
                    reason="Explicitly stated.",
                    category=RequirementCategory.TIMELINE,
                )
            ],
            unclear=[],
            missing=[],
        )

        result = validate_requirements_evidence(breakdown, SAMPLE_REQUEST)

        self.assertEqual(len(result.confirmed), 1)
        self.assertEqual(len(result.unclear), 0)
        self.assertEqual(
            result.confirmed[0].evidence.quote,
            "redesigned website before Q3 launch.",
        )

    def test_fabricated_quote_demotes_confirmed_to_unclear(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="req-2",
                    title="Mobile app launch",
                    description="Build an iOS and Android app.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="build an iOS app in Q3"),
                    reason="Initial claim.",
                )
            ],
            unclear=[],
            missing=[],
        )

        result = validate_requirements_evidence(breakdown, SAMPLE_REQUEST)

        self.assertEqual(len(result.confirmed), 0)
        self.assertEqual(len(result.unclear), 1)
        demoted = result.unclear[0]
        self.assertIs(demoted.status, RequirementStatus.UNCLEAR)
        self.assertIsNone(demoted.evidence)
        self.assertIn("Initial claim.", demoted.reason)
        self.assertIn(UNVERIFIED_CONFIRMED_NOTE, demoted.reason)

    def test_no_whitespace_or_case_normalization(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="req-3",
                    title="Case/whitespace mismatch",
                    description="Differs by casing and extra space.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="Redesigned  website before Q3"),
                    reason=None,
                )
            ],
            unclear=[],
            missing=[],
        )

        result = validate_requirements_evidence(breakdown, SAMPLE_REQUEST)

        self.assertEqual(len(result.confirmed), 0)
        self.assertEqual(len(result.unclear), 1)
        self.assertIsNone(result.unclear[0].evidence)
        self.assertEqual(result.unclear[0].reason, UNVERIFIED_CONFIRMED_NOTE)

    def test_confirmed_without_evidence_demotes_with_clear_note(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="req-4",
                    title="No quote provided",
                    description="Confirmed without evidence.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=None,
                    reason=None,
                )
            ],
            unclear=[],
            missing=[],
        )

        result = validate_requirements_evidence(breakdown, SAMPLE_REQUEST)

        self.assertEqual(len(result.confirmed), 0)
        self.assertEqual(len(result.unclear), 1)
        self.assertIs(result.unclear[0].status, RequirementStatus.UNCLEAR)
        self.assertIsNone(result.unclear[0].evidence)
        self.assertEqual(result.unclear[0].reason, MISSING_CONFIRMED_EVIDENCE_NOTE)

    def test_whitespace_only_quote_is_rejected_and_demoted(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="req-5",
                    title="Whitespace quote",
                    description="Quote contains only spaces.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="   "),
                    reason=None,
                )
            ],
            unclear=[],
            missing=[],
        )

        result = validate_requirements_evidence(breakdown, SAMPLE_REQUEST)

        self.assertEqual(len(result.confirmed), 0)
        self.assertEqual(len(result.unclear), 1)
        self.assertIsNone(result.unclear[0].evidence)

    def test_unclear_with_unverified_quote_clears_evidence(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[],
            unclear=[
                RequirementItem(
                    id="req-6",
                    title="Modern aesthetic",
                    description="Design direction is vague.",
                    status=RequirementStatus.UNCLEAR,
                    evidence=RequirementEvidence(quote="ultra-minimalist dark theme"),
                    reason="Subjective term.",
                )
            ],
            missing=[],
        )

        result = validate_requirements_evidence(breakdown, SAMPLE_REQUEST)

        self.assertEqual(len(result.unclear), 1)
        self.assertIsNone(result.unclear[0].evidence)
        self.assertIn("Subjective term.", result.unclear[0].reason)
        self.assertIn(UNVERIFIED_UNCLEAR_NOTE, result.unclear[0].reason)

    def test_missing_with_stray_quote_clears_evidence(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[],
            unclear=[],
            missing=[
                RequirementItem(
                    id="req-7",
                    title="Payment provider",
                    description="Not specified.",
                    status=RequirementStatus.MISSING,
                    evidence=RequirementEvidence(quote="pay a deposit online"),
                    reason="Missing provider name.",
                )
            ],
        )

        result = validate_requirements_evidence(breakdown, SAMPLE_REQUEST)

        self.assertEqual(len(result.missing), 1)
        self.assertIsNone(result.missing[0].evidence)
        self.assertIn(MISSING_EVIDENCE_NOTE, result.missing[0].reason)

    def test_valid_evidence_preserves_project_brief_unchanged(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="req-v1",
                    title="Q3 website redesign",
                    description="Redesign the site before Q3.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="redesigned website before Q3 launch."),
                    reason="Explicitly stated.",
                )
            ],
            unclear=[],
            missing=[],
        )
        brief = ProjectBrief(
            overview="Redesign website before Q3 launch.",
            objectives=["Launch refreshed website"],
            confirmed_scope=["Marketing website redesign targeting Q3"],
            unresolved_decisions=["Payment provider"],
            acceptance_criteria=["Site renders cleanly on mobile"],
        )

        verified, reconciled, _ = validate_and_reconcile_analysis(breakdown, brief, SAMPLE_REQUEST)

        self.assertEqual(len(verified.confirmed), 1)
        self.assertEqual(reconciled, brief)

    def test_all_confirmed_fabricated_clears_confirmed_scope_and_tracks_unresolved(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="req-f1",
                    title="Native iOS app",
                    description="Build an iOS mobile application.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="native iOS app"),
                    reason="Model claimed confirmed.",
                ),
                RequirementItem(
                    id="req-f2",
                    title="CRM sync",
                    description="Integrate with Salesforce.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="sync with Salesforce"),
                    reason="Model claimed confirmed.",
                ),
            ],
            unclear=[],
            missing=[],
        )
        brief = ProjectBrief(
            overview="Project draft overview.",
            objectives=["Ship project"],
            confirmed_scope=["iOS app for customers", "Salesforce integration"],
            unresolved_decisions=["Budget range"],
            acceptance_criteria=["Client approves scope"],
        )

        verified, reconciled, _ = validate_and_reconcile_analysis(breakdown, brief, SAMPLE_REQUEST)

        self.assertEqual(verified.confirmed, [])
        self.assertEqual([item.id for item in verified.unclear], ["req-f1", "req-f2"])
        self.assertEqual(reconciled.confirmed_scope, [])
        self.assertEqual(
            reconciled.unresolved_decisions,
            ["Budget range", "Native iOS app", "CRM sync"],
        )

    def test_partial_demotion_removes_paraphrased_scope_and_keeps_verified(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="req-p1",
                    title="Website redesign before Q3 launch",
                    description="Redesign the website before Q3.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="redesigned website before Q3 launch."),
                    reason="Verified quote.",
                ),
                RequirementItem(
                    id="req-p2",
                    title="Native mobile application",
                    description="Claimed mobile app.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="native mobile app by July"),
                    reason="Fabricated quote.",
                ),
            ],
            unclear=[],
            missing=[],
        )
        brief = ProjectBrief(
            overview="Redesign website and deliver mobile app.",
            objectives=["Deliver redesign"],
            confirmed_scope=[
                "Marketing site redesign",
                "Build a mobile app for iOS/Android",  # paraphrase of demoted req-p2
            ],
            unresolved_decisions=["native mobile application", "Payment provider"],
            acceptance_criteria=["Mobile web renders cleanly"],
        )

        verified, reconciled, _ = validate_and_reconcile_analysis(breakdown, brief, SAMPLE_REQUEST)

        self.assertEqual([item.id for item in verified.confirmed], ["req-p1"])
        self.assertEqual([item.id for item in verified.unclear], ["req-p2"])
        self.assertEqual(reconciled.confirmed_scope, ["Website redesign before Q3 launch"])
        # Case-insensitive dedup prevents adding "Native mobile application" twice
        self.assertEqual(
            reconciled.unresolved_decisions,
            ["native mobile application", "Payment provider"],
        )

    def test_zero_confirmed_originally_clears_ungrounded_confirmed_scope(self) -> None:
        breakdown = RequirementsBreakdown(confirmed=[], unclear=[], missing=[])
        brief = ProjectBrief(
            overview="Vague client inquiry.",
            objectives=["Clarify goals"],
            confirmed_scope=["Unverified scope leaked into brief"],
            unresolved_decisions=["Everything"],
            acceptance_criteria=["Scope agreed"],
        )

        verified, reconciled, _ = validate_and_reconcile_analysis(breakdown, brief, SAMPLE_REQUEST)

        self.assertEqual(verified.confirmed, [])
        self.assertEqual(reconciled.confirmed_scope, [])
        self.assertEqual(reconciled.unresolved_decisions, ["Everything"])

    def test_unclear_performance_requirement_remains_in_unresolved_decisions(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="REQ-001",
                    title="Redesigned website before Q3 launch",
                    description="Redesign the website before Q3.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="redesigned website before Q3 launch."),
                    reason="Explicitly stated.",
                )
            ],
            unclear=[
                RequirementItem(
                    id="REQ-002",
                    title="Mobile performance target",
                    description="Client asked for a faster experience without benchmarks.",
                    status=RequirementStatus.UNCLEAR,
                    evidence=RequirementEvidence(quote="It should feel modern"),
                    reason="No measurable performance metric specified.",
                )
            ],
            missing=[],
        )
        brief = ProjectBrief(
            overview="Website redesign.",
            objectives=["Refresh site"],
            confirmed_scope=["Redesigned website before Q3 launch"],
            unresolved_decisions=[],
            acceptance_criteria=["Site launches"],
        )
        questions = [
            ClarificationQuestion(
                id="Q-001",
                question="What target mobile performance metrics should we meet?",
                priority=PriorityLevel.HIGH,
                related_area="performance",
            )
        ]

        verified, reconciled, unique_q = validate_and_reconcile_analysis(
            breakdown, brief, SAMPLE_REQUEST, questions
        )

        self.assertIn("Mobile performance target", reconciled.unresolved_decisions)
        # Matching question exists -> no "missing question" note added, raw ID not exposed
        self.assertNotIn(NO_QUESTION_TRACEABILITY_NOTE, verified.unclear[0].reason)
        self.assertNotIn("REQ-002", reconciled.unresolved_decisions[0])
        self.assertEqual(verified.unclear[0].id, "REQ-002")
        self.assertEqual(len(unique_q), 1)

    def test_missing_budget_requirement_remains_in_unresolved_decisions_without_evidence(
        self,
    ) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[],
            unclear=[],
            missing=[
                RequirementItem(
                    id="REQ-010",
                    title="Project budget range",
                    description="Budget was not stated.",
                    status=RequirementStatus.MISSING,
                    evidence=RequirementEvidence(quote="pay a deposit online"),
                    reason="No budget provided.",
                )
            ],
        )
        brief = ProjectBrief(
            overview="Draft overview.",
            objectives=[],
            confirmed_scope=[],
            unresolved_decisions=[],
            acceptance_criteria=[],
        )

        verified, reconciled, _ = validate_and_reconcile_analysis(
            breakdown, brief, SAMPLE_REQUEST, []
        )

        self.assertIsNone(verified.missing[0].evidence)
        self.assertIn("Project budget range", reconciled.unresolved_decisions)
        self.assertEqual(verified.missing[0].id, "REQ-010")

    def test_unclear_without_question_or_reason_gets_explicit_note_not_fake_question(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[],
            unclear=[
                RequirementItem(
                    id="REQ-020",
                    title="Brand visual direction",
                    description="Modern design requested without references.",
                    status=RequirementStatus.UNCLEAR,
                    evidence=RequirementEvidence(quote="It should feel modern"),
                    reason="Subjective description.",
                ),
                RequirementItem(
                    id="REQ-021",
                    title="Footer copyright wording",
                    description="Mentioned briefly.",
                    status=RequirementStatus.UNCLEAR,
                    evidence=None,
                    reason="No clarification question needed; standard placeholder can be swapped at handoff.",
                ),
            ],
            missing=[],
        )
        brief = ProjectBrief(
            overview="Draft overview.",
            objectives=[],
            confirmed_scope=[],
            unresolved_decisions=[],
            acceptance_criteria=[],
        )

        verified, reconciled, unique_q = validate_and_reconcile_analysis(
            breakdown, brief, SAMPLE_REQUEST, []
        )

        # No fake questions invented
        self.assertEqual(unique_q, [])
        # Item without question or explicit no-question reason receives honest traceability note
        self.assertIn(NO_QUESTION_TRACEABILITY_NOTE, verified.unclear[0].reason)
        # Item with explicit no-question reason is left unchanged
        self.assertNotIn(NO_QUESTION_TRACEABILITY_NOTE, verified.unclear[1].reason)
        # Both remain tracked in unresolved_decisions
        self.assertEqual(
            reconciled.unresolved_decisions,
            ["Brand visual direction", "Footer copyright wording"],
        )

    def test_multiple_unresolved_requirements_all_preserved(self) -> None:
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="REQ-100",
                    title="Unverified native app",
                    description="Model hallucinated quote.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="native mobile app"),
                    reason=None,
                )
            ],
            unclear=[
                RequirementItem(
                    id="REQ-101",
                    title="Mobile performance target",
                    description="Qualitative speed claim.",
                    status=RequirementStatus.UNCLEAR,
                    evidence=None,
                    reason="No metric given.",
                )
            ],
            missing=[
                RequirementItem(
                    id="REQ-102",
                    title="Payment provider",
                    description="Not specified.",
                    status=RequirementStatus.MISSING,
                    evidence=None,
                    reason="Not mentioned.",
                ),
                RequirementItem(
                    id="REQ-103",
                    title="Launch deadline",
                    description="No target date.",
                    status=RequirementStatus.MISSING,
                    evidence=None,
                    reason="Not mentioned.",
                ),
            ],
        )
        brief = ProjectBrief(
            overview="Draft.",
            objectives=[],
            confirmed_scope=["Unverified native app"],
            unresolved_decisions=["Payment provider details"],
            acceptance_criteria=[],
        )

        verified, reconciled, _ = validate_and_reconcile_analysis(
            breakdown, brief, SAMPLE_REQUEST, []
        )

        self.assertEqual(reconciled.confirmed_scope, [])
        self.assertEqual([i.id for i in verified.unclear], ["REQ-100", "REQ-101"])
        # Existing "Payment provider details" already covers "Payment provider" (word boundary)
        self.assertEqual(
            reconciled.unresolved_decisions,
            [
                "Payment provider details",
                "Unverified native app",
                "Mobile performance target",
                "Launch deadline",
            ],
        )
        # No raw IDs leaked into user-facing unresolved_decisions
        joined = " ".join(reconciled.unresolved_decisions)
        for raw_id in ("REQ-100", "REQ-101", "REQ-102", "REQ-103"):
            self.assertNotIn(raw_id, joined)

    def test_duplicate_clarification_questions_are_deduplicated(self) -> None:
        questions = [
            ClarificationQuestion(
                id="Q-1",
                question="What is your target launch date?",
                priority=PriorityLevel.HIGH,
                related_area="timeline",
            ),
            ClarificationQuestion(
                id="Q-2",
                question="  what is your   target launch date? ",
                priority=PriorityLevel.LOW,
                related_area="timeline",
            ),
            ClarificationQuestion(
                id="Q-3",
                question="Which payment provider will you use?",
                priority=PriorityLevel.HIGH,
                related_area="integration",
            ),
        ]

        result = deduplicate_clarification_questions(questions)

        self.assertEqual([q.id for q in result], ["Q-1", "Q-3"])
        self.assertIs(result[0].priority, PriorityLevel.HIGH)

    def test_full_ecommerce_assumption_formatted_as_warning_not_fact(self) -> None:
        assumptions = [
            AssumptionItem(
                id="ASM-10",
                statement="Full e-commerce checkout and payment processing will be included.",
                risk=PriorityLevel.HIGH,
                basis="Client only mentioned browsing products and a cart.",
                impact="Scope expansion if checkout is assumed without confirmation.",
            )
        ]

        result = normalize_assumption_warnings(assumptions)

        self.assertEqual(len(result), 1)
        self.assertEqual(result[0].id, "ASM-10")
        self.assertIs(result[0].risk, PriorityLevel.HIGH)
        self.assertEqual(
            result[0].statement,
            f"{ASSUMPTION_WARNING_PREFIX} Full e-commerce checkout and payment processing will be included.",
        )
        self.assertEqual(result[0].basis, assumptions[0].basis)
        self.assertEqual(result[0].impact, assumptions[0].impact)

    def test_launch_soon_warning_not_double_prefixed_or_turned_into_deadline(self) -> None:
        assumptions = [
            AssumptionItem(
                id="ASM-11",
                statement="Do not assume: 'launch soon' means within one month.",
                risk=PriorityLevel.MEDIUM,
                basis="Timeline wording is ambiguous.",
                impact="Unagreed launch commitments risk missed expectations.",
            )
        ]

        result = normalize_assumption_warnings(assumptions)

        self.assertEqual(
            result[0].statement,
            "Do not assume: 'launch soon' means within one month.",
        )
        self.assertNotIn("Do not assume: Do not assume:", result[0].statement)

    def test_launch_soon_with_30_days_triggers_warning_without_demotion_or_rewrite(self) -> None:
        request = "We want to launch soon with a redesigned website."
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="REQ-N1",
                    title="Website launch timing",
                    description="Launch within 30 days.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="launch soon"),
                    reason="Stated by client.",
                )
            ],
            unclear=[],
            missing=[],
        )

        result = validate_requirements_evidence(breakdown, request)

        self.assertEqual(len(result.confirmed), 1)
        self.assertEqual(len(result.unclear), 0)
        item = result.confirmed[0]
        self.assertIs(item.status, RequirementStatus.CONFIRMED)
        self.assertEqual(item.description, "Launch within 30 days.")
        self.assertIn("Stated by client.", item.reason)
        self.assertIn(UNVERIFIED_NUMERIC_DESCRIPTION_NOTE, item.reason)

    def test_lighthouse_score_absent_from_evidence_triggers_warning(self) -> None:
        request = "The website should work well on mobile phones."
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="REQ-N2",
                    title="Mobile compatibility",
                    description="Achieve a Lighthouse score of 95+.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="work well on mobile phones"),
                    reason=None,
                )
            ],
            unclear=[],
            missing=[],
        )

        result = validate_requirements_evidence(breakdown, request)

        item = result.confirmed[0]
        self.assertIs(item.status, RequirementStatus.CONFIRMED)
        self.assertEqual(item.description, "Achieve a Lighthouse score of 95+.")
        self.assertEqual(item.reason, UNVERIFIED_NUMERIC_DESCRIPTION_NOTE)

    def test_explicit_numbers_and_identifiers_do_not_trigger_false_positive(self) -> None:
        cases = [
            ("launch in 30 days", "Launch in 30 days."),
            ("redesign before Q3 launch", "Redesign before Q3 launch."),
            ("budget is $5,000", "Budget cap of $5000."),
            ("support OAuth2 login and v2 endpoints", "Support OAuth2 login and v2 endpoints with 2FA."),
        ]
        for quote, description in cases:
            with self.subTest(quote=quote):
                item = RequirementItem(
                    id="REQ-N3",
                    title="Test item",
                    description=description,
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote=quote),
                    reason="Grounded.",
                )
                checked = check_numeric_commitments(item)
                self.assertEqual(checked.reason, "Grounded.")

    def test_numeric_warning_is_idempotent_on_repeated_validation(self) -> None:
        request = "We want to launch soon."
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="REQ-N4",
                    title="Launch timeline",
                    description="Launch within 30 days.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="launch soon"),
                    reason="Initial note.",
                )
            ],
            unclear=[],
            missing=[],
        )

        first = validate_requirements_evidence(breakdown, request)
        second = validate_requirements_evidence(first, request)

        reason = second.confirmed[0].reason
        self.assertEqual(reason.count(UNVERIFIED_NUMERIC_DESCRIPTION_NOTE), 1)
        self.assertTrue(reason.startswith("Initial note. "))

    def test_confirmed_capability_stays_confirmed_alongside_unclear_and_missing_details(
        self,
    ) -> None:
        request = "I need an e-commerce website with a payment gateway."
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="REQ-C1",
                    title="Payment gateway",
                    description="Include a payment gateway.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="payment gateway"),
                    reason="Explicitly requested.",
                )
            ],
            unclear=[
                RequirementItem(
                    id="REQ-U1",
                    title="Payment provider",
                    description="Payment gateway was mentioned without naming a provider.",
                    status=RequirementStatus.UNCLEAR,
                    evidence=RequirementEvidence(quote="payment gateway"),
                    reason="Provider unspecified.",
                )
            ],
            missing=[
                RequirementItem(
                    id="REQ-M1",
                    title="Target audience",
                    description="Target audience was not mentioned.",
                    status=RequirementStatus.MISSING,
                    evidence=None,
                    reason="Not mentioned in request.",
                )
            ],
        )

        result = validate_requirements_evidence(breakdown, request)

        self.assertEqual([i.id for i in result.confirmed], ["REQ-C1"])
        self.assertEqual([i.id for i in result.unclear], ["REQ-U1"])
        self.assertEqual(result.unclear[0].evidence.quote, "payment gateway")
        self.assertEqual([i.id for i in result.missing], ["REQ-M1"])
        self.assertIsNone(result.missing[0].evidence)

    def test_original_unclear_without_evidence_gets_reviewer_note_idempotently(self) -> None:
        request = "Build a website."
        breakdown = RequirementsBreakdown(
            confirmed=[],
            unclear=[
                RequirementItem(
                    id="REQ-U2",
                    title="Colour palette",
                    description="Exact colours not specified.",
                    status=RequirementStatus.UNCLEAR,
                    evidence=None,
                    reason="Original note.",
                )
            ],
            missing=[],
        )

        first = validate_requirements_evidence(breakdown, request)
        second = validate_requirements_evidence(first, request)

        self.assertEqual(len(second.unclear), 1)
        self.assertEqual(len(second.missing), 0)  # never silently reclassified
        self.assertIs(second.unclear[0].status, RequirementStatus.UNCLEAR)
        self.assertEqual(second.unclear[0].reason.count(UNCLEAR_WITHOUT_EVIDENCE_NOTE), 1)
        self.assertTrue(second.unclear[0].reason.startswith("Original note. "))

    def test_demoted_confirmed_item_does_not_receive_original_unclear_evidence_note(self) -> None:
        request = "Build a website."
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="REQ-C2",
                    title="Blog section",
                    description="Include a blog.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(quote="include a blog"),
                    reason="Initial.",
                )
            ],
            unclear=[],
            missing=[],
        )

        first = validate_requirements_evidence(breakdown, request)
        second = validate_requirements_evidence(first, request)

        demoted = second.unclear[0]
        self.assertIn(UNVERIFIED_CONFIRMED_NOTE, demoted.reason)
        self.assertNotIn(UNCLEAR_WITHOUT_EVIDENCE_NOTE, demoted.reason)

    def test_scenario_c_exact_contiguous_quote_remains_confirmed(self) -> None:
        request = (
            "We need a mobile application for our college with events, announcements, "
            "and academic updates on Android and iOS."
        )
        breakdown = RequirementsBreakdown(
            confirmed=[
                RequirementItem(
                    id="REQ-C1",
                    title="College mobile application",
                    description="Build a mobile application for the college.",
                    status=RequirementStatus.CONFIRMED,
                    evidence=RequirementEvidence(
                        quote="mobile application for our college"
                    ),
                    reason="Explicitly requested.",
                )
            ],
            unclear=[],
            missing=[],
        )
        brief = ProjectBrief(
            overview="Mobile app for college events, announcements, and academic updates.",
            objectives=["Provide a college mobile application"],
            confirmed_scope=["College mobile application"],
            unresolved_decisions=[],
            acceptance_criteria=["College mobile application is available on Android and iOS."],
        )

        verified, reconciled, _ = validate_and_reconcile_analysis(breakdown, brief, request, [])

        self.assertEqual([i.id for i in verified.confirmed], ["REQ-C1"])
        self.assertEqual(verified.unclear, [])
        self.assertEqual(
            verified.confirmed[0].evidence.quote,
            "mobile application for our college",
        )
        self.assertEqual(reconciled.confirmed_scope, ["College mobile application"])

    def test_quote_drift_cases_remain_strictly_demoted_and_reconciled(self) -> None:
        request = (
            "We need a mobile application for our college with events, announcements, "
            "and academic updates on Android and iOS."
        )
        drift_cases = [
            ("casing_drift", "Mobile application for our college"),
            ("ellipsis_stitching", "mobile application ... Android and iOS"),
            ("whitespace_drift", "mobile  application for our college"),
        ]

        for label, bad_quote in drift_cases:
            with self.subTest(case=label):
                breakdown = RequirementsBreakdown(
                    confirmed=[
                        RequirementItem(
                            id="REQ-C1",
                            title="College mobile application",
                            description="Build a mobile application for the college.",
                            status=RequirementStatus.CONFIRMED,
                            evidence=RequirementEvidence(quote=bad_quote),
                            reason="Explicitly requested.",
                        )
                    ],
                    unclear=[],
                    missing=[],
                )
                brief = ProjectBrief(
                    overview="College mobile app.",
                    objectives=["Launch college app"],
                    confirmed_scope=["College mobile application"],
                    unresolved_decisions=[],
                    acceptance_criteria=["Users can open the app."],
                )

                verified, reconciled, _ = validate_and_reconcile_analysis(
                    breakdown, brief, request, []
                )

                self.assertEqual(verified.confirmed, [])
                self.assertEqual(len(verified.unclear), 1)
                demoted = verified.unclear[0]
                self.assertIs(demoted.status, RequirementStatus.UNCLEAR)
                self.assertIsNone(demoted.evidence)
                self.assertIn(UNVERIFIED_CONFIRMED_NOTE, demoted.reason)
                self.assertEqual(reconciled.confirmed_scope, [])
                self.assertIn("College mobile application", reconciled.unresolved_decisions)

    def test_punctuation_bounded_titles_not_duplicated_in_unresolved_decisions(self) -> None:
        request = 'It should feel "modern and faster on mobile" with an API v2 (beta).'
        breakdown = RequirementsBreakdown(
            confirmed=[],
            unclear=[
                RequirementItem(
                    id="REQ-U1",
                    title='"Modern and faster on mobile"',
                    description="Design direction stated qualitatively.",
                    status=RequirementStatus.UNCLEAR,
                    evidence=RequirementEvidence(quote='"modern and faster on mobile"'),
                    reason="No measurable benchmark.",
                ),
                RequirementItem(
                    id="REQ-U2",
                    title="API v2 (beta)",
                    description="Beta API version mentioned without endpoint scope.",
                    status=RequirementStatus.UNCLEAR,
                    evidence=RequirementEvidence(quote="API v2 (beta)"),
                    reason="Endpoints not specified.",
                ),
            ],
            missing=[],
        )
        brief = ProjectBrief(
            overview="Modern site with beta API.",
            objectives=["Launch site"],
            confirmed_scope=[],
            unresolved_decisions=[
                'Target design for "modern and faster on mobile"',
                "Scope of API v2 (beta)",
            ],
            acceptance_criteria=["Review agreed benchmarks."],
        )

        _, reconciled, _ = validate_and_reconcile_analysis(breakdown, brief, request, [])

        self.assertEqual(
            reconciled.unresolved_decisions,
            [
                'Target design for "modern and faster on mobile"',
                "Scope of API v2 (beta)",
            ],
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
