import type {
  AnalysisResponse,
  AssumptionItem,
  ClarificationQuestion,
  ProjectBrief,
} from '../types/analysis.ts'

export const ACCEPTANCE_CRITERIA_HEADING =
  'Proposed Acceptance Criteria — Requires Client Confirmation'

export const ACCEPTANCE_CRITERIA_WARNING =
  'These are suggested ways to evaluate the project. They have not been approved by the client unless explicitly confirmed.'

export const ASSUMPTIONS_WARNING_HEADING =
  'Warnings — Unsupported Assumptions (Do Not Treat as Confirmed)'

export const ASSUMPTIONS_WARNING_NOTE =
  'These are warnings about unconfirmed inferences, not confirmed client intent, promised features, or agreed timelines or budgets.'

export function formatBriefTextSection(title: string, text: string): string {
  const body = text.trim() || 'None provided.'
  return `${title}\n${body}`
}

export function formatBriefListSection(title: string, items: string[], note?: string): string {
  const body = items.length > 0 ? items.map((item) => `- ${item}`).join('\n') : 'None listed.'
  return note ? `${title}\n${note}\n${body}` : `${title}\n${body}`
}

export function formatAssumptionsWarningSection(assumptions: AssumptionItem[]): string {
  const lines = assumptions.map((item) => {
    const trimmed = item.statement.trim()
    const statement = /^do not assume:/i.test(trimmed) ? trimmed : `Do not assume: ${trimmed}`
    return item.basis ? `- ${statement} (Basis: ${item.basis})` : `- ${statement}`
  })
  const body = lines.length > 0 ? lines.join('\n') : 'None listed.'
  return `${ASSUMPTIONS_WARNING_HEADING}\n${ASSUMPTIONS_WARNING_NOTE}\n${body}`
}

export function formatClarificationQuestions(items: readonly ClarificationQuestion[]): string {
  if (items.length === 0) return 'No clarification questions.'
  return [
    'Clarification Questions',
    '',
    ...items.map((item, index) => `${index + 1}. ${item.question.trim()}`),
  ].join('\n')
}

export function formatCompleteProjectBrief(
  brief: ProjectBrief,
  unsupportedAssumptions?: AssumptionItem[],
): string {
  const sections = [
    'PROJECT BRIEF',
    '',
    formatBriefTextSection('Overview', brief.overview),
    '',
    formatBriefListSection('Objectives', brief.objectives),
    '',
    formatBriefListSection('Confirmed Scope', brief.confirmed_scope),
    '',
    formatBriefListSection('Unresolved Decisions', brief.unresolved_decisions),
    '',
    formatBriefListSection(
      ACCEPTANCE_CRITERIA_HEADING,
      brief.acceptance_criteria,
      ACCEPTANCE_CRITERIA_WARNING,
    ),
  ]

  if (unsupportedAssumptions && unsupportedAssumptions.length > 0) {
    sections.push('', formatAssumptionsWarningSection(unsupportedAssumptions))
  }

  return sections.join('\n')
}

function areStringArraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  return a.every((value, index) => value === b[index])
}

export function isBriefFieldModified(
  original: ProjectBrief,
  current: ProjectBrief,
  field: keyof ProjectBrief,
): boolean {
  if (field === 'overview') {
    return original.overview !== current.overview
  }
  return !areStringArraysEqual(original[field], current[field])
}

export function hasLocalEdits(
  original: AnalysisResponse,
  current: AnalysisResponse,
  completedDeliverableIds: ReadonlySet<string>,
): boolean {
  if (completedDeliverableIds.size > 0) return true

  const reqGroups: readonly (keyof AnalysisResponse['requirements'])[] = [
    'confirmed',
    'unclear',
    'missing',
  ]
  const requirementsChanged = reqGroups.some((group) => {
    const origItems = original.requirements[group]
    const currItems = current.requirements[group]
    if (origItems.length !== currItems.length) return true
    return origItems.some(
      (item, index) =>
        item.title !== currItems[index]?.title ||
        item.description !== currItems[index]?.description,
    )
  })

  if (requirementsChanged) return true

  const briefChanged =
    original.project_brief.overview !== current.project_brief.overview ||
    !areStringArraysEqual(original.project_brief.objectives, current.project_brief.objectives) ||
    !areStringArraysEqual(
      original.project_brief.confirmed_scope,
      current.project_brief.confirmed_scope,
    ) ||
    !areStringArraysEqual(
      original.project_brief.unresolved_decisions,
      current.project_brief.unresolved_decisions,
    ) ||
    !areStringArraysEqual(
      original.project_brief.acceptance_criteria,
      current.project_brief.acceptance_criteria,
    )

  if (briefChanged) return true

  if (original.clarification_questions.length !== current.clarification_questions.length) {
    return true
  }

  return original.clarification_questions.some(
    (question, index) => question.question !== current.clarification_questions[index]?.question,
  )
}
