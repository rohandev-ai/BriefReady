import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it } from 'node:test'
import { SAMPLE_ANALYSIS_FIXTURE } from '../src/fixtures/sampleAnalysisFixture.ts'
import type { AnalysisResponse } from '../src/types/analysis.ts'
import { formatClarificationQuestions, hasLocalEdits } from '../src/utils/formatBrief.ts'
import { buildProjectChecklistItems, formatChecklistText } from '../src/utils/projectChecklist.ts'
import { isUnresolvedInternalId } from '../src/utils/resolveDependencies.ts'
import {
  DEFAULT_SIDEBAR_WIDTH,
  MAX_SIDEBAR_WIDTH,
  MIN_SIDEBAR_WIDTH,
  clampSidebarWidth,
} from '../src/utils/sidebarLayout.ts'

const CHECKLIST_COMPONENT_PATH = resolve(
  import.meta.dirname,
  '../src/components/results/DeliverablesChecklistSection.tsx',
)
const RESULTS_VIEW_PATH = resolve(
  import.meta.dirname,
  '../src/components/results/AnalysisResultsView.tsx',
)
const NAVBAR_PATH = resolve(import.meta.dirname, '../src/components/Navbar.tsx')

describe('Resizable sidebar layout', () => {
  it('clamps dragged widths safely within allowed bounds', () => {
    assert.equal(clampSidebarWidth(100), MIN_SIDEBAR_WIDTH)
    assert.equal(clampSidebarWidth(260), 260)
    assert.equal(clampSidebarWidth(900), MAX_SIDEBAR_WIDTH)
    assert.equal(clampSidebarWidth(Number.NaN), DEFAULT_SIDEBAR_WIDTH)
  })
})

describe('Custom clarification questions and complete final checklist', () => {
  it('includes deliverables, confirmed items, questions (including user-added), gaps, and assumptions', () => {
    const analysis: AnalysisResponse = structuredClone(SAMPLE_ANALYSIS_FIXTURE)
    analysis.clarification_questions.push({
      id: 'q-custom-1',
      question: 'Do you need multilingual content support at launch?',
      priority: 'high',
      related_area: 'Content',
      context: 'Impacts CMS structure and design layout.',
    })

    assert.equal(hasLocalEdits(SAMPLE_ANALYSIS_FIXTURE, analysis, new Set()), true)
    assert.equal(isUnresolvedInternalId('q-custom-1'), true)

    const copiedQuestions = formatClarificationQuestions(analysis.clarification_questions)
    assert.ok(copiedQuestions.includes('Do you need multilingual content support at launch?'))
    assert.ok(!copiedQuestions.includes('q-custom-1'))

    const checklist = buildProjectChecklistItems(analysis)
    const expectedTotal =
      analysis.deliverables.length +
      analysis.requirements.confirmed.length +
      analysis.clarification_questions.length +
      analysis.requirements.unclear.length +
      analysis.requirements.missing.length +
      analysis.unsupported_assumptions.length

    assert.equal(checklist.length, expectedTotal)
    assert.ok(
      checklist.some(
        (item) =>
          item.category === 'questions' &&
          item.title === 'Do you need multilingual content support at launch?',
      ),
    )

    const completed = new Set([checklist[0].key])
    const formattedChecklist = formatChecklistText(checklist, completed)
    assert.ok(formattedChecklist.includes(`1/${checklist.length} completed`))
    assert.ok(formattedChecklist.includes(`- [x] [${checklist[0].categoryLabel}] ${checklist[0].title}`))
    assert.ok(formattedChecklist.includes(`- [ ] [${checklist[1].categoryLabel}] ${checklist[1].title}`))
  })

  it('uses green check styling instead of line-through and places checklist last after Project Brief', () => {
    const checklistSource = readFileSync(CHECKLIST_COMPONENT_PATH, 'utf-8')
    assert.ok(
      !checklistSource.includes('line-through'),
      'Completed checklist items must turn green with check instead of strike-through',
    )
    assert.ok(checklistSource.includes('bg-confirmed-accent'))
    assert.ok(checklistSource.includes('bg-confirmed-bg'))
    assert.ok(checklistSource.includes('text-confirmed'))

    const resultsSource = readFileSync(RESULTS_VIEW_PATH, 'utf-8')
    const briefIdx = resultsSource.indexOf('<ProjectBriefSection')
    const checklistIdx = resultsSource.indexOf('<DeliverablesChecklistSection')
    assert.ok(
      briefIdx >= 0 && checklistIdx > briefIdx,
      'Complete checklist must appear last, after ProjectBriefSection',
    )
    assert.ok(!resultsSource.includes('max-w-5xl'), 'Results workspace should span full page width')

    const navbarSource = readFileSync(NAVBAR_PATH, 'utf-8')
    assert.ok(!navbarSource.includes('max-w-5xl'), 'Navbar should place logo flush left and controls flush right across full width')
  })
})
