import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { SAMPLE_ANALYSIS_FIXTURE } from '../src/fixtures/sampleAnalysisFixture.ts'
import type { DependencyLookup } from '../src/utils/resolveDependencies.ts'
import {
  isUnresolvedInternalId,
  resolveDependencyLabels,
} from '../src/utils/resolveDependencies.ts'
import { formatCompleteProjectBrief } from '../src/utils/formatBrief.ts'

const LOOKUP: DependencyLookup = {
  deliverables: [
    { id: 'DEL-002', title: 'UI/UX Design Mockups' },
    { id: 'del-3', title: 'Product Catalog Build' },
  ],
  requirements: [
    {
      id: 'REQ-007',
      title: 'Payment provider selection',
      description: 'No payment provider selected.',
      status: 'missing',
      evidence: null,
      reason: 'Not specified.',
    },
    {
      id: 'req-u4',
      title: 'Deposit amount and policy details',
      description: 'Deposit rules undefined.',
      status: 'unclear',
      evidence: { quote: 'pay a deposit' },
      reason: 'Undefined amount.',
    },
  ],
  clarificationQuestions: [
    {
      id: 'q-1',
      question: 'Which payment tool do you use?',
      priority: 'high',
      related_area: 'Booking & Payments',
    },
    {
      id: 'Q-002',
      question: 'What is the target timeline?',
      priority: 'medium',
      related_area: null,
    },
  ],
  unsupportedAssumptions: [
    {
      id: 'ASM-001',
      statement: 'Do not assume: Stripe will be used.',
      risk: 'high',
    },
  ],
}

describe('Dependency label resolution (Task A6)', () => {
  it('resolves matching deliverable ID to its title', () => {
    assert.deepEqual(resolveDependencyLabels(['DEL-002'], LOOKUP), ['UI/UX Design Mockups'])
  })

  it('resolves case-mismatched deliverable ID correctly', () => {
    assert.deepEqual(resolveDependencyLabels(['del-002', 'DEL-3'], LOOKUP), [
      'UI/UX Design Mockups',
      'Product Catalog Build',
    ])
  })

  it('resolves requirement IDs to their requirement title', () => {
    assert.deepEqual(resolveDependencyLabels(['REQ-007', 'REQ-U4'], LOOKUP), [
      'Payment provider selection',
      'Deposit amount and policy details',
    ])
  })

  it('resolves clarification question IDs to concise human-readable labels', () => {
    assert.deepEqual(resolveDependencyLabels(['q-1', 'Q-002'], LOOKUP), [
      'Booking & Payments',
      'Open clarification question',
    ])
  })

  it('resolves unsupported assumption IDs to concise warning label', () => {
    assert.deepEqual(resolveDependencyLabels(['ASM-001', 'asm-001'], LOOKUP), [
      'Unconfirmed assumption warning',
    ])
  })

  it('suppresses unknown internal IDs matching known project formats', () => {
    const unknownIds = ['req-c1', 'req-u4', 'req-m1', 'REQ-001', 'REQ-007', 'asm-1', 'ASM-001', 'q-1', 'Q-001', 'del-1', 'DEL-999']
    for (const id of unknownIds) {
      assert.equal(isUnresolvedInternalId(id), true, `Expected internal ID match: ${id}`)
    }
    assert.deepEqual(resolveDependencyLabels(['DEL-999', 'req-c9', 'asm-42', 'q-99'], LOOKUP), [])
  })

  it('preserves ordinary human-readable dependency phrases unchanged', () => {
    const phrases = [
      'Phase 2 sign-off',
      'Q3 launch date',
      'Payment provider and refund policy confirmation',
    ]
    for (const phrase of phrases) {
      assert.equal(isUnresolvedInternalId(phrase), false, `Should not suppress phrase: ${phrase}`)
    }
    assert.deepEqual(resolveDependencyLabels(phrases, LOOKUP), phrases)
  })

  it('keeps valid labels and phrases while suppressing unresolved IDs in mixed lists', () => {
    const result = resolveDependencyLabels(
      ['del-002', 'DEL-999', 'REQ-007', 'q-9', 'Phase 2 sign-off', 'ASM-001'],
      LOOKUP,
    )
    assert.deepEqual(result, [
      'UI/UX Design Mockups',
      'Payment provider selection',
      'Phase 2 sign-off',
      'Unconfirmed assumption warning',
    ])
  })

  it('returns empty array when nothing displayable remains (hiding Depends on line)', () => {
    assert.deepEqual(resolveDependencyLabels(['DEL-999', 'req-m9', 'Q-404', '   '], LOOKUP), [])
    assert.deepEqual(resolveDependencyLabels([], LOOKUP), [])
    assert.deepEqual(resolveDependencyLabels(null, LOOKUP), [])
    assert.deepEqual(resolveDependencyLabels(undefined, LOOKUP), [])
  })

  it('does not mutate original dependency arrays or introduce IDs into copied brief text', () => {
    const originalDependsOn = ['del-002', 'DEL-999', 'q-1', 'Phase 2 sign-off']
    const snapshot = [...originalDependsOn]

    const labels = resolveDependencyLabels(originalDependsOn, LOOKUP)
    assert.deepEqual(originalDependsOn, snapshot)
    assert.ok(labels.length > 0)

    const copied = formatCompleteProjectBrief(
      SAMPLE_ANALYSIS_FIXTURE.project_brief,
      SAMPLE_ANALYSIS_FIXTURE.unsupported_assumptions,
    )
    for (const id of ['req-c1', 'req-u1', 'req-m1', 'asm-1', 'q-1', 'del-1']) {
      assert.ok(!copied.includes(id), `Copied brief should not contain internal ID: ${id}`)
    }
  })
})
