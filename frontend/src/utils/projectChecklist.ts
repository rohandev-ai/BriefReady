import type { AnalysisResponse } from '../types/analysis.ts'
import { resolveDependencyLabels } from './resolveDependencies.ts'

export type ChecklistCategory =
  | 'deliverables'
  | 'confirmed'
  | 'questions'
  | 'gaps'
  | 'assumptions'

export interface ProjectChecklistItem {
  /** Internal stable key kept strictly outside canonical AnalysisResponse. */
  key: string
  category: ChecklistCategory
  categoryLabel: string
  title: string
  detail?: string
  meta?: string
  dependencies?: string[]
}

export function buildProjectChecklistItems(data: AnalysisResponse): ProjectChecklistItem[] {
  const items: ProjectChecklistItem[] = []

  const allRequirements = [
    ...data.requirements.confirmed,
    ...data.requirements.unclear,
    ...data.requirements.missing,
  ]

  const dependencyLookup = {
    deliverables: data.deliverables,
    requirements: allRequirements,
    clarificationQuestions: data.clarification_questions,
    unsupportedAssumptions: data.unsupported_assumptions,
  }

  for (const deliverable of data.deliverables) {
    const deps = resolveDependencyLabels(deliverable.depends_on, dependencyLookup)
    items.push({
      key: `del:${deliverable.id}`,
      category: 'deliverables',
      categoryLabel: 'Deliverable',
      title: deliverable.title,
      detail: deliverable.description ?? undefined,
      meta: deliverable.phase ?? undefined,
      dependencies: deps.length > 0 ? deps : undefined,
    })
  }

  for (const req of data.requirements.confirmed) {
    items.push({
      key: `req:${req.id}`,
      category: 'confirmed',
      categoryLabel: 'Confirmed scope',
      title: req.title,
      detail: req.description,
      meta: req.category ?? undefined,
    })
  }

  for (const question of data.clarification_questions) {
    items.push({
      key: `q:${question.id}`,
      category: 'questions',
      categoryLabel: 'Question',
      title: question.question,
      detail: question.context ?? undefined,
      meta: question.related_area ?? `${question.priority} priority`,
    })
  }

  for (const req of data.requirements.unclear) {
    items.push({
      key: `req:${req.id}`,
      category: 'gaps',
      categoryLabel: 'Unclear',
      title: req.title,
      detail: req.description,
      meta: 'Clarify with client',
    })
  }

  for (const req of data.requirements.missing) {
    items.push({
      key: `req:${req.id}`,
      category: 'gaps',
      categoryLabel: 'Missing',
      title: req.title,
      detail: req.description,
      meta: 'Needs client decision',
    })
  }

  for (const assumption of data.unsupported_assumptions) {
    items.push({
      key: `asm:${assumption.id}`,
      category: 'assumptions',
      categoryLabel: 'Assumption warning',
      title: assumption.statement,
      detail: assumption.basis ?? undefined,
      meta: `${assumption.risk} risk`,
    })
  }

  return items
}

export function formatChecklistText(
  items: readonly ProjectChecklistItem[],
  completedKeys: ReadonlySet<string>,
): string {
  if (items.length === 0) return 'Project Checklist\n\nNo items listed.'

  const completedCount = items.reduce(
    (count, item) => (completedKeys.has(item.key) ? count + 1 : count),
    0,
  )

  const lines = [
    `Project Checklist (${completedCount}/${items.length} completed)`,
    '',
    ...items.map((item) => {
      const mark = completedKeys.has(item.key) ? '[x]' : '[ ]'
      return `- ${mark} [${item.categoryLabel}] ${item.title}`
    }),
  ]

  return lines.join('\n')
}
