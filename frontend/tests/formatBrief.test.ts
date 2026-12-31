import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { SAMPLE_ANALYSIS_FIXTURE } from '../src/fixtures/sampleAnalysisFixture.ts'
import type { AssumptionItem, ProjectBrief } from '../src/types/analysis.ts'
import {
  ACCEPTANCE_CRITERIA_HEADING,
  ACCEPTANCE_CRITERIA_WARNING,
  ASSUMPTIONS_WARNING_HEADING,
  ASSUMPTIONS_WARNING_NOTE,
  formatAssumptionsWarningSection,
  formatBriefListSection,
  formatClarificationQuestions,
  formatCompleteProjectBrief,
  isBriefFieldModified,
} from '../src/utils/formatBrief.ts'

const BASE_BRIEF: ProjectBrief = {
  overview: 'Redesign the marketing website before Q3.',
  objectives: ['Refresh the mobile experience'],
  confirmed_scope: ['Website redesign targeting Q3'],
  unresolved_decisions: ['Payment gateway selection'],
  acceptance_criteria: ['Pages render cleanly on mobile and desktop viewports.'],
}

const SAMPLE_ASSUMPTIONS: AssumptionItem[] = [
  {
    id: 'ASM-1',
    statement: 'Full e-commerce checkout is included.',
    risk: 'high',
    basis: 'Only product browsing and cart were mentioned.',
  },
  {
    id: 'ASM-2',
    statement: "Do not assume: 'launch soon' means within one month.",
    risk: 'medium',
    basis: 'Timeline wording is ambiguous.',
  },
]

describe('Acceptance criteria trust labels and copy formatting', () => {
  it('uses the required proposed heading and confirmation warning', () => {
    assert.equal(
      ACCEPTANCE_CRITERIA_HEADING,
      'Proposed Acceptance Criteria — Requires Client Confirmation',
    )
    assert.equal(
      ACCEPTANCE_CRITERIA_WARNING,
      'These are suggested ways to evaluate the project. They have not been approved by the client unless explicitly confirmed.',
    )
  })

  it('preserves the warning when copying the acceptance criteria section', () => {
    const copied = formatBriefListSection(
      ACCEPTANCE_CRITERIA_HEADING,
      BASE_BRIEF.acceptance_criteria,
      ACCEPTANCE_CRITERIA_WARNING,
    )
    assert.equal(
      copied,
      [
        ACCEPTANCE_CRITERIA_HEADING,
        ACCEPTANCE_CRITERIA_WARNING,
        '- Pages render cleanly on mobile and desktop viewports.',
      ].join('\n'),
    )
  })

  it('preserves the warning when copying an empty acceptance criteria section', () => {
    const copied = formatBriefListSection(
      ACCEPTANCE_CRITERIA_HEADING,
      [],
      ACCEPTANCE_CRITERIA_WARNING,
    )
    assert.equal(
      copied,
      [ACCEPTANCE_CRITERIA_HEADING, ACCEPTANCE_CRITERIA_WARNING, 'None listed.'].join('\n'),
    )
  })

  it('preserves the proposed heading and warning when copying the full brief', () => {
    const copied = formatCompleteProjectBrief(BASE_BRIEF)
    assert.ok(copied.includes(ACCEPTANCE_CRITERIA_HEADING))
    assert.ok(copied.includes(ACCEPTANCE_CRITERIA_WARNING))
    assert.ok(copied.includes('- Pages render cleanly on mobile and desktop viewports.'))
    assert.ok(
      copied.indexOf(ACCEPTANCE_CRITERIA_HEADING) < copied.indexOf(ACCEPTANCE_CRITERIA_WARNING),
    )
    assert.ok(
      copied.indexOf(ACCEPTANCE_CRITERIA_WARNING) <
        copied.indexOf('- Pages render cleanly on mobile and desktop viewports.'),
    )
  })

  it('preserves the heading and warning after acceptance criteria are edited', () => {
    const editedBrief: ProjectBrief = {
      ...BASE_BRIEF,
      acceptance_criteria: [
        'Client can review a staging link before launch.',
        'Mobile navigation opens and closes cleanly.',
      ],
    }

    assert.equal(isBriefFieldModified(BASE_BRIEF, editedBrief, 'acceptance_criteria'), true)

    const sectionCopy = formatBriefListSection(
      ACCEPTANCE_CRITERIA_HEADING,
      editedBrief.acceptance_criteria,
      ACCEPTANCE_CRITERIA_WARNING,
    )
    const fullCopy = formatCompleteProjectBrief(editedBrief)

    assert.ok(sectionCopy.includes(ACCEPTANCE_CRITERIA_HEADING))
    assert.ok(sectionCopy.includes(ACCEPTANCE_CRITERIA_WARNING))
    assert.ok(sectionCopy.includes('- Client can review a staging link before launch.'))

    assert.ok(fullCopy.includes(ACCEPTANCE_CRITERIA_HEADING))
    assert.ok(fullCopy.includes(ACCEPTANCE_CRITERIA_WARNING))
    assert.ok(fullCopy.includes('- Mobile navigation opens and closes cleanly.'))
  })

  it('maintains existing AnalysisResponse compatibility for acceptance_criteria', () => {
    assert.ok(Array.isArray(SAMPLE_ANALYSIS_FIXTURE.project_brief.acceptance_criteria))
    assert.ok(SAMPLE_ANALYSIS_FIXTURE.project_brief.acceptance_criteria.length > 0)
    const formatted = formatCompleteProjectBrief(SAMPLE_ANALYSIS_FIXTURE.project_brief)
    assert.ok(formatted.includes(ACCEPTANCE_CRITERIA_HEADING))
    assert.ok(formatted.includes(ACCEPTANCE_CRITERIA_WARNING))
  })
})

describe('Unsupported assumption warnings', () => {
  it('formats unsupported assumptions as explicit Do not assume warnings without double-prefixing', () => {
    const section = formatAssumptionsWarningSection(SAMPLE_ASSUMPTIONS)
    assert.ok(section.includes(ASSUMPTIONS_WARNING_HEADING))
    assert.ok(section.includes(ASSUMPTIONS_WARNING_NOTE))
    assert.ok(section.includes('- Do not assume: Full e-commerce checkout is included.'))
    assert.ok(section.includes("- Do not assume: 'launch soon' means within one month."))
    assert.ok(!section.includes('Do not assume: Do not assume:'))
    assert.ok(section.includes('(Basis: Only product browsing and cart were mentioned.)'))
  })

  it('keeps assumption warnings separate from confirmed scope in full-brief copy', () => {
    const copied = formatCompleteProjectBrief(BASE_BRIEF, SAMPLE_ASSUMPTIONS)
    const confirmedIdx = copied.indexOf('Confirmed Scope')
    const warningsIdx = copied.indexOf(ASSUMPTIONS_WARNING_HEADING)
    assert.ok(confirmedIdx >= 0)
    assert.ok(warningsIdx > confirmedIdx)
    const confirmedBlock = copied.slice(confirmedIdx, copied.indexOf('Unresolved Decisions'))
    assert.ok(!confirmedBlock.includes('Full e-commerce checkout'))
    assert.ok(!confirmedBlock.includes('launch soon'))
    assert.ok(copied.includes(ASSUMPTIONS_WARNING_NOTE))
  })

  it('keeps sample fixture assumptions phrased as explicit warnings and API-compatible', () => {
    assert.ok(Array.isArray(SAMPLE_ANALYSIS_FIXTURE.unsupported_assumptions))
    assert.ok(SAMPLE_ANALYSIS_FIXTURE.unsupported_assumptions.length > 0)
    for (const item of SAMPLE_ANALYSIS_FIXTURE.unsupported_assumptions) {
      assert.ok(
        item.statement.startsWith('Do not assume:'),
        `Expected warning prefix on ${item.id}: ${item.statement}`,
      )
    }
  })
})

describe('Missing vs unclear fixture classification', () => {
  it('keeps exact verbatim evidence on every unclear item and null on every missing item', () => {
    const { original_request, requirements } = SAMPLE_ANALYSIS_FIXTURE

    assert.ok(requirements.unclear.length > 0)
    for (const item of requirements.unclear) {
      assert.equal(item.status, 'unclear')
      assert.ok(
        item.evidence !== null && item.evidence.quote.length > 0,
        `Expected verbatim quote on unclear item ${item.id}`,
      )
      assert.ok(
        original_request.includes(item.evidence.quote),
        `Expected exact substring on unclear item ${item.id}: ${item.evidence.quote}`,
      )
    }

    assert.ok(requirements.missing.length > 0)
    for (const item of requirements.missing) {
      assert.equal(item.status, 'missing')
      assert.equal(item.evidence, null, `Expected null evidence on missing item ${item.id}`)
    }
  })
})

describe('Clarification questions copy formatting', () => {
  it('formats numbered questions cleanly without exposing internal IDs', () => {
    const formatted = formatClarificationQuestions([
      {
        id: 'q-1',
        question: 'Which payment provider should we integrate?',
        priority: 'high',
        related_area: 'Payments',
      },
      {
        id: 'q-2',
        question: 'Who will supply final copy and photography?',
        priority: 'medium',
        related_area: 'Content',
      },
    ])

    assert.equal(
      formatted,
      [
        'Clarification Questions',
        '',
        '1. Which payment provider should we integrate?',
        '2. Who will supply final copy and photography?',
      ].join('\n'),
    )
    assert.ok(!formatted.includes('q-1'))
    assert.ok(!formatted.includes('q-2'))
  })

  it('returns a clear fallback when no questions exist', () => {
    assert.equal(formatClarificationQuestions([]), 'No clarification questions.')
  })
})
