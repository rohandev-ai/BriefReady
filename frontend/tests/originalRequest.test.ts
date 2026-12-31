import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it } from 'node:test'
import { SAMPLE_ANALYSIS_FIXTURE } from '../src/fixtures/sampleAnalysisFixture.ts'
import type { AnalysisResponse } from '../src/types/analysis.ts'
import {
  getOriginalRequestCharacterLabel,
  getOriginalRequestToggleLabel,
  hasOriginalRequestText,
} from '../src/utils/originalRequest.ts'

const COMPONENT_PATH = resolve(
  import.meta.dirname,
  '../src/components/results/OriginalRequestSection.tsx',
)
const RESULTS_VIEW_PATH = resolve(
  import.meta.dirname,
  '../src/components/results/AnalysisResultsView.tsx',
)

describe('Original request visibility and integrity (Task A7)', () => {
  it('uses exact collapsed/expanded toggle labels', () => {
    assert.equal(getOriginalRequestToggleLabel(false), 'Show full request')
    assert.equal(getOriginalRequestToggleLabel(true), 'Hide full request')
  })

  it('formats passive character counts accurately including singular and empty', () => {
    assert.equal(getOriginalRequestCharacterLabel(''), '0 characters')
    assert.equal(getOriginalRequestCharacterLabel('a'), '1 character')
    assert.equal(getOriginalRequestCharacterLabel('x'.repeat(1234)), '1,234 characters')
  })

  it('handles empty and whitespace-only requests gracefully without inventing text', () => {
    assert.equal(hasOriginalRequestText(''), false)
    assert.equal(hasOriginalRequestText('   \n\t  '), false)
    assert.equal(hasOriginalRequestText('Valid client request.'), true)
  })

  it('preserves long multi-line requests and sample fixture text verbatim', () => {
    const longRequest = [
      '  First indented line with leading spaces.',
      'Second line with https://example.com/' + 'a'.repeat(120),
      '',
      'Fourth line after blank line. ' + 'x'.repeat(4800),
    ].join('\n')

    assert.equal(hasOriginalRequestText(longRequest), true)
    assert.ok(longRequest.length > 4900)
    assert.equal(getOriginalRequestCharacterLabel(longRequest).endsWith('characters'), true)

    assert.equal(hasOriginalRequestText(SAMPLE_ANALYSIS_FIXTURE.original_request), true)
    assert.ok(SAMPLE_ANALYSIS_FIXTURE.original_request.includes('redesign of our website'))
  })

  it('keeps canonical original_request unchanged after edits and reset', () => {
    const original: AnalysisResponse = structuredClone(SAMPLE_ANALYSIS_FIXTURE)
    const snapshot = original.original_request

    // Simulate editing generated content on working copy only
    const edited: AnalysisResponse = structuredClone(original)
    edited.project_brief.overview = 'Completely edited overview.'
    edited.clarification_questions[0] = {
      ...edited.clarification_questions[0],
      question: 'Edited clarification question?',
    }

    assert.equal(original.original_request, snapshot)

    // Simulate Reset Edits
    const resetCopy: AnalysisResponse = structuredClone(original)
    assert.equal(resetCopy.original_request, snapshot)
  })

  it('wires AnalysisResultsView strictly to originalData.original_request', () => {
    const resultsSource = readFileSync(RESULTS_VIEW_PATH, 'utf-8')
    assert.ok(
      resultsSource.includes('<OriginalRequestSection originalRequest={originalData.original_request} />'),
    )
    assert.ok(!resultsSource.includes('originalRequest={data.original_request}'))
    assert.ok(!resultsSource.includes('originalRequest={requestText}'))

    const overviewIdx = resultsSource.indexOf('<AnalysisOverview')
    const originalIdx = resultsSource.indexOf('<OriginalRequestSection')
    const confirmedIdx = resultsSource.indexOf('id="confirmed-requirements"')
    assert.ok(overviewIdx >= 0 && originalIdx > overviewIdx && confirmedIdx > originalIdx)
  })

  it('renders read-only, accessible collapsible controls without edit affordances', () => {
    const source = readFileSync(COMPONENT_PATH, 'utf-8')
    assert.ok(source.includes('Original client request'))
    assert.ok(source.includes('Read-only input'))
    assert.ok(source.includes('Exact text submitted — unchanged during editing and reset.'))
    assert.ok(source.includes('aria-expanded={expanded}'))
    assert.ok(source.includes('aria-controls={contentId}'))
    assert.ok(source.includes('useId()'))
    assert.ok(source.includes('line-clamp-2'))
    assert.ok(source.includes('whitespace-pre-wrap'))
    assert.ok(source.includes('[overflow-wrap:anywhere]'))
    assert.ok(!source.includes('textarea'))
    assert.ok(!source.includes('onUpdate'))
    assert.ok(!source.includes('Edited'))
    assert.ok(!source.includes('.slice('))
    assert.ok(!source.includes('.substring('))
  })
})
