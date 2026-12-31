import { useState, type FormEvent } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Pencil,
  Quote,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { RequirementItem, RequirementStatus } from '../../types/analysis.ts'
import { SectionHeader } from './SectionHeader.tsx'
import { CategoryTag, RequirementStatusBadge } from './StatusBadge.tsx'

interface RequirementListSectionProps {
  id: string
  title: string
  description: string
  status: RequirementStatus
  items: RequirementItem[]
  originalItems?: RequirementItem[]
  emptyMessage: string
  onUpdateRequirement?: (
    status: RequirementStatus,
    id: string,
    nextTitle: string,
    nextDescription: string,
  ) => void
}

interface VariantStyle {
  icon: LucideIcon
  iconClassName: string
  accentBorder: string
  dotClass: string
}

const VARIANT_STYLES: Record<RequirementStatus, VariantStyle> = {
  confirmed: {
    icon: CheckCircle2,
    iconClassName: 'border-confirmed-border bg-confirmed-bg text-confirmed',
    accentBorder: 'border-l-confirmed-accent',
    dotClass: 'bg-confirmed-accent',
  },
  unclear: {
    icon: AlertTriangle,
    iconClassName: 'border-unclear-border bg-unclear-bg text-unclear',
    accentBorder: 'border-l-unclear-accent',
    dotClass: 'bg-unclear-accent',
  },
  missing: {
    icon: AlertCircle,
    iconClassName: 'border-missing-border bg-missing-bg text-missing',
    accentBorder: 'border-l-missing-accent',
    dotClass: 'bg-missing-accent',
  },
}

export function RequirementListSection({
  id,
  title,
  description,
  status,
  items,
  originalItems,
  emptyMessage,
  onUpdateRequirement,
}: RequirementListSectionProps) {
  const headingId = `${id}-heading`
  const { icon, iconClassName, accentBorder, dotClass } = VARIANT_STYLES[status]
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftDescription, setDraftDescription] = useState('')
  const [draftError, setDraftError] = useState<string | null>(null)

  const startEdit = (item: RequirementItem) => {
    setEditingId(item.id)
    setDraftTitle(item.title)
    setDraftDescription(item.description)
    setDraftError(null)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setDraftTitle('')
    setDraftDescription('')
    setDraftError(null)
  }

  const handleSave = (event: FormEvent<HTMLFormElement>, itemId: string) => {
    event.preventDefault()
    const cleanTitle = draftTitle.trim()
    const cleanDescription = draftDescription.trim()

    if (!cleanTitle || !cleanDescription) {
      setDraftError('Both requirement title and summary are required.')
      return
    }

    onUpdateRequirement?.(status, itemId, cleanTitle, cleanDescription)
    setEditingId(null)
    setDraftTitle('')
    setDraftDescription('')
    setDraftError(null)
  }

  const isEdited = (item: RequirementItem, index: number): boolean => {
    if (!originalItems) return false
    const original = originalItems.find((entry) => entry.id === item.id) ?? originalItems[index]
    return Boolean(
      original && (original.title !== item.title || original.description !== item.description),
    )
  }

  const renderEditForm = (item: RequirementItem) => {
    const titleInputId = `edit-req-title-${item.id}`
    const descInputId = `edit-req-desc-${item.id}`
    const errorId = `edit-req-error-${item.id}`

    return (
      <form onSubmit={(event) => handleSave(event, item.id)} noValidate>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-ink-muted">
            Editing requirement (status and client quote remain read-only)
          </span>
          <RequirementStatusBadge status={item.status} />
        </div>

        <div className="mt-3.5 flex flex-col gap-3">
          <div>
            <label
              htmlFor={titleInputId}
              className="mb-1 block text-sm font-medium text-ink-secondary"
            >
              Title
            </label>
            <input
              id={titleInputId}
              type="text"
              value={draftTitle}
              autoFocus
              onChange={(e) => {
                setDraftTitle(e.target.value)
                if (draftError) setDraftError(null)
              }}
              aria-invalid={draftError && !draftTitle.trim() ? 'true' : 'false'}
              aria-describedby={draftError ? errorId : undefined}
              className="w-full rounded-[10px] border border-border-strong bg-canvas px-3.5 py-2.5 text-base font-medium text-ink transition-colors focus:border-accent-interactive focus:bg-surface"
            />
          </div>

          <div>
            <label
              htmlFor={descInputId}
              className="mb-1 block text-sm font-medium text-ink-secondary"
            >
              {status === 'unclear'
                ? 'What is unclear'
                : status === 'missing'
                  ? 'What information is missing'
                  : 'Description'}
            </label>
            <textarea
              id={descInputId}
              value={draftDescription}
              rows={3}
              onChange={(e) => {
                setDraftDescription(e.target.value)
                if (draftError) setDraftError(null)
              }}
              aria-invalid={draftError && !draftDescription.trim() ? 'true' : 'false'}
              aria-describedby={draftError ? errorId : undefined}
              className="min-h-[5.5rem] w-full resize-y rounded-[10px] border border-border-strong bg-canvas px-3.5 py-2.5 text-base leading-relaxed text-ink transition-colors focus:border-accent-interactive focus:bg-surface"
            />
          </div>
        </div>

        {draftError && (
          <p
            id={errorId}
            role="alert"
            className="mt-2.5 flex items-center gap-1.5 text-sm font-medium text-error"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{draftError}</span>
          </p>
        )}

        <div className="mt-4 flex items-center justify-end gap-2">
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
    )
  }

  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-24">
      <div className="mb-4">
        <SectionHeader
          headingId={headingId}
          title={title}
          description={description}
          icon={icon}
          iconClassName={iconClassName}
          count={items.length}
        />
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong bg-surface/70 px-5 py-6 text-base text-ink-muted">
          {emptyMessage}
        </p>
      ) : status === 'confirmed' ? (
        /* B. Confirmed requirements — Clean Structured Requirements Ledger */
        <div className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-card)]">
          <div
            aria-hidden="true"
            className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_auto] gap-6 border-b border-border-default bg-subtle px-5 py-2.5 text-sm font-medium text-ink-muted md:grid"
          >
            <span>Requirement &amp; description</span>
            <span>Exact original-request evidence</span>
            <span>Status &amp; action</span>
          </div>
          <ul role="list" className="divide-y divide-border-default">
            {items.map((item, index) => {
              const isEditing = editingId === item.id
              const wasEdited = isEdited(item, index)

              return (
                <li
                  key={item.id}
                  className={`br-surface-transition border-l-[3px] p-5 hover:bg-subtle/25 ${accentBorder}`}
                >
                  {isEditing ? (
                    renderEditForm(item)
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_auto] md:items-start md:gap-6">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-[1.0625rem] font-semibold tracking-[-0.01em] text-ink">
                            {item.title}
                          </h3>
                          {wasEdited && (
                            <span className="inline-flex items-center rounded-[8px] border border-accent-border bg-accent-subtle px-2 py-0.5 text-sm font-medium text-accent-interactive">
                              Edited
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-base leading-relaxed text-ink-secondary">
                          {item.description}
                        </p>
                        {item.category && (
                          <div className="mt-2.5">
                            <CategoryTag label={item.category} />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        {item.evidence?.quote ? (
                          <blockquote className="flex items-start gap-2 rounded-[10px] border border-border-default border-l-2 border-l-confirmed-accent bg-subtle/75 px-3.5 py-2.5 text-sm leading-relaxed text-ink-secondary">
                            <Quote
                              className="mt-0.5 h-4 w-4 shrink-0 text-confirmed"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 italic">
                              &ldquo;{item.evidence.quote}&rdquo;
                              {item.evidence.source && (
                                <span className="ml-1.5 not-italic text-ink-muted">
                                  — {item.evidence.source}
                                </span>
                              )}
                            </span>
                          </blockquote>
                        ) : (
                          <p className="text-sm text-ink-muted">No verbatim quote recorded.</p>
                        )}
                      </div>

                      <div className="flex flex-row items-center justify-between gap-2 md:flex-col md:items-end md:justify-start">
                        <RequirementStatusBadge status="confirmed" />
                        {onUpdateRequirement && (
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            aria-label={`Edit requirement ${item.title}`}
                            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ) : status === 'unclear' ? (
        /* C. Unclear requirements — Distinct Amber Clarification Queue */
        <ul role="list" className="flex flex-col gap-3.5">
          {items.map((item, index) => {
            const isEditing = editingId === item.id
            const wasEdited = isEdited(item, index)

            return (
              <li
                key={item.id}
                className={`br-surface-transition overflow-hidden rounded-xl border border-unclear-border/70 border-l-[4px] bg-surface p-5 shadow-[var(--shadow-card)] hover:-translate-y-[1px] hover:shadow-[var(--shadow-hover)] ${accentBorder}`}
              >
                {isEditing ? (
                  renderEditForm(item)
                ) : (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotClass}`}
                          aria-hidden="true"
                        />
                        <h3 className="font-display text-lg font-semibold tracking-[-0.015em] text-ink">
                          {item.title}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {wasEdited && (
                          <span className="inline-flex items-center rounded-[8px] border border-accent-border bg-accent-subtle px-2 py-0.5 text-sm font-medium text-accent-interactive">
                            Edited
                          </span>
                        )}
                        {item.category && <CategoryTag label={item.category} />}
                        <RequirementStatusBadge status="unclear" />
                      </div>
                    </div>

                    <dl className="mt-4 grid grid-cols-1 gap-4 border-t border-border-default pt-4 md:grid-cols-2">
                      <div>
                        <dt className="text-sm font-semibold text-unclear">What is unclear</dt>
                        <dd className="mt-1 text-base leading-relaxed text-ink-secondary">
                          {item.description}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-semibold text-ink">
                          Why clarification is needed
                        </dt>
                        <dd className="mt-1 text-base leading-relaxed text-ink-secondary">
                          {item.reason || 'Additional detail is needed to finalize this scope.'}
                        </dd>
                      </div>
                    </dl>

                    {item.evidence?.quote && (
                      <blockquote className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-unclear-border/70 bg-unclear-bg/60 px-3.5 py-2.5 text-sm leading-relaxed text-ink-secondary">
                        <Quote
                          className="mt-0.5 h-4 w-4 shrink-0 text-unclear"
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <span className="font-semibold text-ink">Original evidence: </span>
                          <span className="italic">&ldquo;{item.evidence.quote}&rdquo;</span>
                          {item.evidence.source && (
                            <span className="ml-1.5 text-ink-muted">— {item.evidence.source}</span>
                          )}
                        </span>
                      </blockquote>
                    )}

                    {onUpdateRequirement && (
                      <div className="mt-4 flex items-center justify-end border-t border-border-default pt-2.5">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          aria-label={`Edit requirement ${item.title}`}
                          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                      </div>
                    )}
                  </>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        /* D. Missing requirements — Restrained Red Gap Register (no fabricated evidence) */
        <div className="overflow-hidden rounded-xl border border-missing-border/70 bg-surface shadow-[var(--shadow-card)]">
          <ul role="list" className="divide-y divide-border-default">
            {items.map((item, index) => {
              const isEditing = editingId === item.id
              const wasEdited = isEdited(item, index)

              return (
                <li
                  key={item.id}
                  className={`br-surface-transition border-l-[4px] p-5 hover:bg-subtle/25 ${accentBorder}`}
                >
                  {isEditing ? (
                    renderEditForm(item)
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2.5">
                        <h3 className="font-display text-lg font-semibold tracking-[-0.015em] text-ink">
                          {item.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {wasEdited && (
                            <span className="inline-flex items-center rounded-[8px] border border-accent-border bg-accent-subtle px-2 py-0.5 text-sm font-medium text-accent-interactive">
                              Edited
                            </span>
                          )}
                          {item.category && <CategoryTag label={item.category} />}
                          <RequirementStatusBadge status="missing" />
                        </div>
                      </div>

                      <dl className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                          <dt className="text-sm font-semibold text-missing">
                            What information is missing
                          </dt>
                          <dd className="mt-1 text-base leading-relaxed text-ink-secondary">
                            {item.description}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-sm font-semibold text-ink">Why it matters</dt>
                          <dd className="mt-1 text-base leading-relaxed text-ink-secondary">
                            {item.reason || 'Affects project scope, effort, or delivery decisions.'}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border-default pt-3">
                        <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-missing-border bg-missing-bg px-2.5 py-0.5 text-sm font-medium text-missing">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Client confirmation needed</span>
                        </span>

                        {onUpdateRequirement && (
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            aria-label={`Edit requirement ${item.title}`}
                            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
