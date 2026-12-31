import { useState, type ChangeEvent, type FormEvent } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  FileCheck2,
  Pencil,
  Target,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { AssumptionItem, ProjectBrief } from '../../types/analysis.ts'
import {
  ACCEPTANCE_CRITERIA_HEADING,
  ACCEPTANCE_CRITERIA_WARNING,
  formatBriefListSection,
  formatBriefTextSection,
  formatCompleteProjectBrief,
  isBriefFieldModified,
} from '../../utils/formatBrief.ts'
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
  statusNote?: string
  statusNoteClass?: string
  description?: string
  icon: LucideIcon
  iconClassName: string
  bulletClass: string
  emptyMessage: string
}

const BRIEF_LIST_SECTIONS: readonly BriefListConfig[] = [
  {
    num: '02',
    field: 'objectives',
    title: 'Objectives',
    icon: Target,
    iconClassName: 'text-accent-interactive',
    bulletClass: 'marker:text-accent-interactive',
    emptyMessage: 'No objectives documented yet.',
  },
  {
    num: '03',
    field: 'confirmed_scope',
    title: 'Confirmed scope',
    statusNote: 'Confirmed client scope',
    statusNoteClass: 'border-confirmed-border bg-confirmed-bg text-confirmed',
    icon: CheckCircle2,
    iconClassName: 'text-confirmed',
    bulletClass: 'marker:text-confirmed-accent',
    emptyMessage: 'No confirmed scope items documented yet.',
  },
  {
    num: '04',
    field: 'unresolved_decisions',
    title: 'Unresolved decisions',
    statusNote: 'Needs client decision',
    statusNoteClass: 'border-unclear-border bg-unclear-bg text-unclear',
    icon: AlertTriangle,
    iconClassName: 'text-unclear',
    bulletClass: 'marker:text-unclear-accent',
    emptyMessage: 'No unresolved decisions remaining.',
  },
  {
    num: '05',
    field: 'acceptance_criteria',
    title: ACCEPTANCE_CRITERIA_HEADING,
    statusNote: 'Proposed — not yet approved',
    statusNoteClass: 'border-assumption-border bg-assumption-bg text-assumption',
    description: ACCEPTANCE_CRITERIA_WARNING,
    icon: FileCheck2,
    iconClassName: 'text-assumption',
    bulletClass: 'marker:text-assumption-accent',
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

  const handleSave = (event: FormEvent<HTMLFormElement>, field: BriefField) => {
    event.preventDefault()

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

  const wasEdited = (field: BriefField) =>
    originalBrief ? isBriefFieldModified(originalBrief, brief, field) : false

  const renderSectionActions = (field: BriefField, title: string, getText: () => string) => (
    <div className="flex flex-wrap items-center gap-1">
      {wasEdited(field) && (
        <span className="mr-1 inline-flex items-center rounded-[8px] border border-accent-border bg-accent-subtle px-2.5 py-0.5 text-sm font-medium text-accent-interactive">
          Edited
        </span>
      )}
      <CopyButton getText={getText} ariaLabel={`Copy ${title} section`} label="Copy" />
      {onUpdateBrief && (
        <button
          type="button"
          onClick={() => startEdit(field)}
          aria-label={`Edit ${title} section`}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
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
      className="br-surface-transition scroll-mt-24 overflow-hidden rounded-xl border border-border-strong bg-surface shadow-[var(--shadow-elevated)]"
    >
      {/* Strong Deep Purple Document Cover Header */}
      <header className="border-b border-brief-cover-border bg-brief-cover px-6 py-8 text-brief-cover-text sm:px-10 sm:py-10">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0">
            {/* Brand wordmark + BR monogram adapted for deep purple cover */}
            <div className="flex items-center gap-2.5">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 32 32"
                fill="none"
                className="h-7 w-7 shrink-0"
                aria-hidden="true"
              >
                <rect width="32" height="32" rx="7" fill="var(--brief-cover-text)" />
                <path
                  d="M6.5 7.25h5.8c2.6 0 4.2 1.25 4.2 3.3 0 1.45-.78 2.45-2 2.88 1.5.42 2.4 1.62 2.4 3.22 0 2.38-1.8 3.9-4.65 3.9H6.5V7.25Zm5.25 5.35c1.1 0 1.8-.52 1.8-1.42 0-.92-.7-1.4-1.8-1.4H9.45v2.82h2.3Zm.35 5.42c1.25 0 1.98-.6 1.98-1.58 0-1-.75-1.56-1.98-1.56H9.45v3.14h2.65Z"
                  fill="var(--brief-cover-bg)"
                />
                <path
                  d="M17.95 7.25h5.35c2.95 0 4.7 1.55 4.7 4.02 0 1.9-.98 3.26-2.62 3.83l2.92 5.45h-3.35l-2.55-4.96h-1.5v4.96h-2.95V7.25Zm5.05 5.92c1.3 0 2.08-.68 2.08-1.78 0-1.1-.78-1.68-2.08-1.68h-2.1v3.46h2.1Z"
                  fill="var(--brief-cover-bg)"
                />
                <rect
                  x="6.5"
                  y="23.25"
                  width="19"
                  height="2.25"
                  rx="1"
                  fill="var(--brief-cover-accent)"
                />
              </svg>
              <span className="font-display text-lg font-bold tracking-[-0.025em] text-brief-cover-text">
                BriefReady<span className="text-brief-cover-accent" aria-hidden="true">.</span>
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-[8px] border border-brief-cover-border bg-brief-cover-surface px-3 py-1 text-sm font-semibold tracking-[0.06em] text-brief-cover-text uppercase">
                <span className="h-2 w-2 rounded-full bg-brief-cover-accent" aria-hidden="true" />
                PROJECT BRIEF
              </span>
              <span className="text-sm text-brief-cover-muted">Editable client-facing draft</span>
            </div>

            <h2
              id={headingId}
              className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-brief-cover-text sm:text-[2.25rem] sm:leading-[1.12]"
            >
              Structured Project Brief
            </h2>
            <p className="mt-2.5 max-w-[58ch] text-base leading-relaxed text-brief-cover-muted [text-wrap:pretty]">
              Consolidated scoping document clearly separating confirmed scope, unresolved
              decisions, and proposed acceptance criteria.
            </p>

            {/* Real counts derived directly from the brief arrays */}
            <dl className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-brief-cover-border pt-4 text-sm text-brief-cover-muted">
              <div className="flex items-center gap-2">
                <dt>Confirmed scope:</dt>
                <dd className="font-semibold text-brief-cover-text tabular-nums">
                  {brief.confirmed_scope.length}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <dt>Unresolved decisions:</dt>
                <dd className="font-semibold text-brief-cover-text tabular-nums">
                  {brief.unresolved_decisions.length}
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <dt>Proposed criteria:</dt>
                <dd className="font-semibold text-brief-cover-text tabular-nums">
                  {brief.acceptance_criteria.length}
                </dd>
              </div>
            </dl>
          </div>

          <CopyButton
            getText={() => formatCompleteProjectBrief(brief, unsupportedAssumptions)}
            ariaLabel="Copy complete project brief"
            label="Copy full brief"
            variant="on-cover"
          />
        </div>
      </header>

      {/* Spacious client-facing document body */}
      <div className="divide-y divide-border-default px-6 py-8 sm:px-12 sm:py-10">
        {/* 01 Project overview */}
        <section className="mx-auto max-w-[72ch] pb-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <span className="text-sm font-bold text-pink tabular-nums">01 —</span>
              <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-ink sm:text-[1.375rem]">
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
                rows={4}
                autoFocus
                aria-invalid={draftError ? 'true' : 'false'}
                aria-describedby={draftError ? 'edit-brief-overview-error' : undefined}
                className={`min-h-[6.5rem] w-full resize-y rounded-[10px] border bg-canvas px-4 py-3 text-base leading-[1.68] text-ink transition-colors focus:bg-surface ${
                  draftError
                    ? 'border-error-border hover:border-error focus:border-error'
                    : 'border-border-strong hover:border-ink-muted focus:border-accent-interactive'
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
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border-default bg-surface px-3.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[10px] bg-accent px-3.5 py-1.5 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover"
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
          ({
            num,
            field,
            title,
            statusNote,
            statusNoteClass,
            description,
            icon: Icon,
            iconClassName,
            bulletClass,
            emptyMessage,
          }) => {
            const items = brief[field]
            const isEditing = editingField === field
            const inputId = `edit-brief-${field}`
            const hintId = `edit-brief-${field}-hint`

            return (
              <section key={field} className="mx-auto max-w-[72ch] py-8 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-sm font-bold text-pink tabular-nums">{num} —</span>
                      <div className="flex min-w-0 items-center gap-2">
                        <Icon className={`h-4.5 w-4.5 shrink-0 ${iconClassName}`} aria-hidden="true" />
                        <h3 className="font-display text-xl font-bold tracking-[-0.02em] text-ink sm:text-[1.375rem]">
                          {title}
                        </h3>
                      </div>
                    </div>
                    {statusNote && (
                      <div className="mt-2.5 pl-7">
                        <span
                          className={`inline-flex items-center rounded-[8px] border px-2.5 py-0.5 text-sm font-medium ${statusNoteClass}`}
                        >
                          {statusNote}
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
                  <p className="mt-4 rounded-[10px] border border-dashed border-assumption-border bg-assumption-bg px-4 py-3 text-sm leading-relaxed text-assumption">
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
                      rows={Math.max(4, items.length + 1)}
                      autoFocus
                      aria-describedby={hintId}
                      className="min-h-[7rem] w-full resize-y rounded-[10px] border border-border-strong bg-canvas px-4 py-3 text-base leading-[1.65] text-ink transition-colors hover:border-ink-muted focus:border-accent-interactive focus:bg-surface"
                    />
                    <div className="mt-3.5 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border-default bg-surface px-3.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                      <button
                        type="submit"
                        className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[10px] bg-accent px-3.5 py-1.5 text-sm font-semibold text-accent-fg transition-colors hover:bg-accent-hover"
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
                    className="mt-4 flex flex-col gap-3 pl-6 text-base leading-[1.7] text-ink-secondary"
                  >
                    {items.map((entry, idx) => (
                      <li key={`${field}-${idx}`} className={`list-disc ${bulletClass}`}>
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

      {/* Subtle document footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border-default bg-subtle px-6 py-4 text-sm text-ink-muted sm:px-10">
        <span>Draft project brief — confirm unresolved decisions before sign-off.</span>
        <span className="font-medium text-ink-secondary">BriefReady</span>
      </footer>
    </article>
  )
}
