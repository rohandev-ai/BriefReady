import { useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react'
import { AlertCircle, Check, Pencil, Printer, X } from 'lucide-react'
import type { AssumptionItem, ProjectBrief } from '../../types/analysis.ts'
import {
  ACCEPTANCE_CRITERIA_HEADING,
  ACCEPTANCE_CRITERIA_WARNING,
  formatBriefListSection,
  formatBriefTextSection,
  formatCompleteProjectBrief,
  isBriefFieldModified,
} from '../../utils/formatBrief.ts'
import { BriefReadyLogo } from '../BriefReadyLogo.tsx'
import { CopyButton } from './CopyButton.tsx'

type BriefField = keyof ProjectBrief

interface ProjectBriefSectionProps {
  brief: ProjectBrief
  originalBrief?: ProjectBrief
  unsupportedAssumptions?: AssumptionItem[]
  onUpdateBrief?: (nextBrief: ProjectBrief) => void
}

interface BriefListConfig {
  num: string
  field: Exclude<BriefField, 'overview'>
  title: string
  statusDot?: string
  statusNote?: string
  description?: string
  emptyMessage: string
}

const BRIEF_LIST_SECTIONS: readonly BriefListConfig[] = [
  {
    num: '02',
    field: 'objectives',
    title: 'Objectives',
    emptyMessage: 'No objectives documented yet.',
  },
  {
    num: '03',
    field: 'confirmed_scope',
    title: 'Confirmed scope',
    statusDot: 'bg-confirmed-accent',
    statusNote: 'Confirmed client scope',
    emptyMessage: 'No confirmed scope items documented yet.',
  },
  {
    num: '04',
    field: 'unresolved_decisions',
    title: 'Unresolved decisions',
    statusDot: 'bg-unclear-accent',
    statusNote: 'Needs client decision',
    emptyMessage: 'No unresolved decisions remaining.',
  },
  {
    num: '05',
    field: 'acceptance_criteria',
    title: ACCEPTANCE_CRITERIA_HEADING,
    statusDot: 'bg-assumption-accent',
    statusNote: 'Proposed — requires confirmation',
    description: ACCEPTANCE_CRITERIA_WARNING,
    emptyMessage: 'No proposed acceptance criteria defined yet.',
  },
]

export function ProjectBriefSection({
  brief,
  originalBrief,
  unsupportedAssumptions,
  onUpdateBrief,
}: ProjectBriefSectionProps) {
  const headingId = 'project-brief-heading'
  const [editingField, setEditingField] = useState<BriefField | null>(null)
  const [draftValue, setDraftValue] = useState('')
  const [draftError, setDraftError] = useState<string | null>(null)

  const startEdit = (field: BriefField) => {
    setEditingField(field)
    setDraftError(null)
    if (field === 'overview') {
      setDraftValue(brief.overview)
    } else {
      setDraftValue(brief[field].join('\n'))
    }
  }

  const cancelEdit = () => {
    setEditingField(null)
    setDraftValue('')
    setDraftError(null)
  }

  const handleDraftChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setDraftValue(event.target.value)
    if (draftError && event.target.value.trim().length > 0) {
      setDraftError(null)
    }
  }

  const commitSave = (field: BriefField) => {
    if (field === 'overview') {
      const trimmed = draftValue.trim()
      if (!trimmed) {
        setDraftError('Project overview cannot be empty.')
        return
      }
      onUpdateBrief?.({ ...brief, overview: trimmed })
    } else {
      const parsedItems = draftValue
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
      onUpdateBrief?.({ ...brief, [field]: parsedItems })
    }

    setEditingField(null)
    setDraftValue('')
    setDraftError(null)
  }

  const handleSave = (event: FormEvent<HTMLFormElement>, field: BriefField) => {
    event.preventDefault()
    commitSave(field)
  }

  const handleEditKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>, field: BriefField) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      cancelEdit()
    } else if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      commitSave(field)
    }
  }

  const wasEdited = (field: BriefField) =>
    originalBrief ? isBriefFieldModified(originalBrief, brief, field) : false

  const renderSectionActions = (field: BriefField, title: string, getText: () => string) => (
    <div className="no-print flex flex-wrap items-center gap-1">
      {wasEdited(field) && (
        <span className="mr-1 rounded-md border border-border-strong bg-subtle px-2 py-0.5 text-sm text-ink-secondary">
          Edited
        </span>
      )}
      <CopyButton getText={getText} ariaLabel={`Copy ${title} section`} label="Copy" />
      {onUpdateBrief && (
        <button
          type="button"
          onClick={() => startEdit(field)}
          aria-label={`Edit ${title} section`}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Edit</span>
        </button>
      )}
    </div>
  )

  return (
    <article
      id="project-brief"
      aria-labelledby={headingId}
      className="scroll-mt-20 overflow-hidden rounded-xl border border-border-strong bg-surface shadow-[var(--shadow-elevated)]"
    >
      {/* Executive charcoal folio header — print-document dignity */}
      <header className="border-b border-brief-cover-border bg-brief-cover px-6 py-8 text-brief-cover-text sm:px-10 sm:py-10">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0">
            <BriefReadyLogo size="sm" inverted />

            <p className="mt-6 font-mono text-xs tracking-[0.08em] text-brief-cover-muted uppercase">
              Project Brief · Editable Draft
            </p>

            <h2
              id={headingId}
              className="mt-2 font-display text-3xl font-medium tracking-[-0.025em] text-brief-cover-text sm:text-[2.375rem] sm:leading-[1.1]"
            >
              Structured Project Brief
            </h2>

            <p className="mt-2.5 max-w-[56ch] text-base leading-relaxed text-brief-cover-muted [text-wrap:pretty]">
              Client-facing scoping document separating confirmed requirements from open decisions
              and proposed evaluation criteria.
            </p>

            <dl className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-brief-cover-border pt-4 text-sm text-brief-cover-muted">
              <div className="flex items-center gap-2">
                <dt>Confirmed scope</dt>
                <dd className="font-mono text-xs font-medium text-brief-cover-text tabular-nums">
                  {brief.confirmed_scope.length}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <dt>Unresolved decisions</dt>
                <dd className="font-mono text-xs font-medium text-brief-cover-text tabular-nums">
                  {brief.unresolved_decisions.length}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <dt>Proposed criteria</dt>
                <dd className="font-mono text-xs font-medium text-brief-cover-text tabular-nums">
                  {brief.acceptance_criteria.length}
                </dd>
              </div>
            </dl>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print or save project brief as PDF"
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-brief-cover-border bg-brief-cover-surface px-3.5 py-2 text-sm font-medium text-brief-cover-text transition-colors hover:opacity-90"
            >
              <Printer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Print</span>
            </button>
            <CopyButton
              getText={() => formatCompleteProjectBrief(brief, unsupportedAssumptions)}
              ariaLabel="Copy complete project brief"
              label="Copy full brief"
              variant="on-cover"
            />
          </div>
        </div>
      </header>

      {/* Spacious printed-document body */}
      <div className="divide-y divide-border-default px-6 py-8 sm:px-12 sm:py-10">
        {/* 01 Project overview */}
        <section className="mx-auto max-w-[68ch] pb-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs text-ink-muted tabular-nums">01</span>
              <h3 className="font-display text-2xl font-medium tracking-[-0.02em] text-ink">
                Project overview
              </h3>
            </div>
            {editingField !== 'overview' &&
              renderSectionActions('overview', 'Project overview', () =>
                formatBriefTextSection('Project Overview', brief.overview),
              )}
          </div>

          {editingField === 'overview' ? (
            <form
              onSubmit={(event) => handleSave(event, 'overview')}
              noValidate
              className="mt-4"
            >
              <label htmlFor="edit-brief-overview" className="visually-hidden">
                Edit project overview
              </label>
              <textarea
                id="edit-brief-overview"
                value={draftValue}
                onChange={handleDraftChange}
                onKeyDown={(event) => handleEditKeyDown(event, 'overview')}
                rows={4}
                autoFocus
                aria-invalid={draftError ? 'true' : 'false'}
                aria-describedby={draftError ? 'edit-brief-overview-error' : undefined}
                className={`min-h-[6.5rem] w-full resize-y rounded-lg border bg-canvas px-4 py-3 text-base leading-[1.7] text-ink transition-colors focus:bg-surface ${
                  draftError
                    ? 'border-error-border focus:border-error'
                    : 'border-border-strong focus:border-ink'
                }`}
              />
              {draftError && (
                <p
                  id="edit-brief-overview-error"
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-sm font-medium text-error"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{draftError}</span>
                </p>
              )}
              <div className="mt-3.5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border-default bg-surface px-3.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Save</span>
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-4 text-[1.0625rem] leading-[1.75] text-ink [text-wrap:pretty]">
              {brief.overview || 'No project overview available.'}
            </p>
          )}
        </section>

        {/* 02–05 Numbered editorial document sections */}
        {BRIEF_LIST_SECTIONS.map(
          ({ num, field, title, statusDot, statusNote, description, emptyMessage }) => {
            const items = brief[field]
            const isEditing = editingField === field
            const inputId = `edit-brief-${field}`
            const hintId = `edit-brief-${field}-hint`

            return (
              <section key={field} className="mx-auto max-w-[68ch] py-8 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-xs text-ink-muted tabular-nums">{num}</span>
                      <h3 className="font-display text-2xl font-medium tracking-[-0.02em] text-ink">
                        {title}
                      </h3>
                    </div>
                    {statusNote && (
                      <div className="mt-2 pl-7">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-border-default bg-subtle px-2.5 py-0.5 text-sm text-ink-secondary">
                          {statusDot && (
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${statusDot}`}
                              aria-hidden="true"
                            />
                          )}
                          <span>{statusNote}</span>
                        </span>
                      </div>
                    )}
                  </div>
                  {!isEditing &&
                    renderSectionActions(field, title, () =>
                      formatBriefListSection(title, items, description),
                    )}
                </div>

                {description && (
                  <p className="mt-4 rounded-lg border border-dashed border-border-strong bg-subtle/75 px-4 py-3 text-sm leading-relaxed text-ink-secondary">
                    {description}
                  </p>
                )}

                {isEditing ? (
                  <form onSubmit={(event) => handleSave(event, field)} noValidate className="mt-4">
                    <label htmlFor={inputId} className="visually-hidden">
                      Edit {title}
                    </label>
                    <p id={hintId} className="mb-2 text-sm text-ink-muted">
                      Enter one item per line. Blank lines are ignored when saving.
                    </p>
                    <textarea
                      id={inputId}
                      value={draftValue}
                      onChange={handleDraftChange}
                      onKeyDown={(event) => handleEditKeyDown(event, field)}
                      rows={Math.max(4, items.length + 1)}
                      autoFocus
                      aria-describedby={hintId}
                      className="min-h-[7rem] w-full resize-y rounded-lg border border-border-strong bg-canvas px-4 py-3 text-base leading-[1.68] text-ink transition-colors focus:border-ink focus:bg-surface"
                    />
                    <div className="mt-3.5 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border-default bg-surface px-3.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="submit"
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                        <span>Save</span>
                      </button>
                    </div>
                  </form>
                ) : items.length === 0 ? (
                  <p className="mt-4 text-base text-ink-muted">{emptyMessage}</p>
                ) : (
                  <ul
                    role="list"
                    className="mt-4 flex flex-col gap-2.5 pl-6 text-base leading-[1.7] text-ink-secondary"
                  >
                    {items.map((entry, idx) => (
                      <li key={`${field}-${idx}`} className="list-disc marker:text-border-strong">
                        {entry}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )
          },
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border-default bg-subtle/45 px-6 py-4 text-sm text-ink-muted sm:px-10">
        <span>Draft brief — confirm unresolved decisions before sign-off.</span>
        <span className="font-display text-base text-ink">BriefReady</span>
      </footer>
    </article>
  )
}
