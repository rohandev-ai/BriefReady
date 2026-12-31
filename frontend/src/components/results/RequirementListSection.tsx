import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { AlertCircle, Check, Pencil, X } from 'lucide-react'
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

const VARIANT_STYLES: Record<RequirementStatus, { dotClass: string; leftRail: string }> = {
  confirmed: {
    dotClass: 'bg-confirmed-accent',
    leftRail: 'border-l-confirmed-accent',
  },
  unclear: {
    dotClass: 'bg-unclear-accent',
    leftRail: 'border-l-unclear-accent',
  },
  missing: {
    dotClass: 'bg-missing-accent',
    leftRail: 'border-l-missing-accent',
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
  const { dotClass, leftRail } = VARIANT_STYLES[status]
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

  const commitSave = (itemId: string) => {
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

  const handleSave = (event: FormEvent<HTMLFormElement>, itemId: string) => {
    event.preventDefault()
    commitSave(itemId)
  }

  const handleEditKeyDown = (
    event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
    itemId: string,
  ) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      cancelEdit()
    } else if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      commitSave(itemId)
    }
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
          <span className="text-sm text-ink-muted">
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
              onKeyDown={(e) => handleEditKeyDown(e, item.id)}
              onChange={(e) => {
                setDraftTitle(e.target.value)
                if (draftError) setDraftError(null)
              }}
              aria-invalid={draftError && !draftTitle.trim() ? 'true' : 'false'}
              aria-describedby={draftError ? errorId : undefined}
              className="w-full rounded-lg border border-border-strong bg-canvas px-3.5 py-2 text-base font-medium text-ink transition-colors focus:border-ink focus:bg-surface"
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
              onKeyDown={(e) => handleEditKeyDown(e, item.id)}
              onChange={(e) => {
                setDraftDescription(e.target.value)
                if (draftError) setDraftError(null)
              }}
              aria-invalid={draftError && !draftDescription.trim() ? 'true' : 'false'}
              aria-describedby={draftError ? errorId : undefined}
              className="min-h-[5rem] w-full resize-y rounded-lg border border-border-strong bg-canvas px-3.5 py-2 text-base leading-relaxed text-ink transition-colors focus:border-ink focus:bg-surface"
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
    )
  }

  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-20">
      <div className="mb-4">
        <SectionHeader
          headingId={headingId}
          title={title}
          description={description}
          dotClass={dotClass}
          count={items.length}
        />
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong bg-surface/60 px-5 py-6 text-base text-ink-muted">
          {emptyMessage}
        </p>
      ) : status === 'confirmed' ? (
        /* Confirmed requirements — Clean editorial ledger */
        <div className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-card)]">
          <div
            aria-hidden="true"
            className="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_auto] gap-6 border-b border-border-default bg-subtle/60 px-5 py-2.5 text-sm text-ink-muted md:grid"
          >
            <span>Requirement</span>
            <span>Exact client quote</span>
            <span>Action</span>
          </div>
          <ul role="list" className="divide-y divide-border-default">
            {items.map((item, index) => {
              const isEditing = editingId === item.id
              const wasEdited = isEdited(item, index)

              return (
                <li
                  key={item.id}
                  className={`border-l-[2px] p-5 transition-colors hover:bg-subtle/25 ${leftRail}`}
                >
                  {isEditing ? (
                    renderEditForm(item)
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_auto] md:items-start md:gap-6">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold tracking-[-0.01em] text-ink">
                            {item.title}
                          </h3>
                          {wasEdited && (
                            <span className="rounded-md border border-border-strong bg-subtle px-2 py-0.5 text-sm text-ink-secondary">
                              Edited
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-base leading-relaxed text-ink-secondary">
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
                          <blockquote className="border-l-2 border-border-strong pl-3.5 text-sm leading-relaxed text-ink-secondary italic">
                            &ldquo;{item.evidence.quote}&rdquo;
                            {item.evidence.source && (
                              <span className="ml-1.5 not-italic text-ink-muted">
                                — {item.evidence.source}
                              </span>
                            )}
                          </blockquote>
                        ) : (
                          <p className="text-sm text-ink-muted">No verbatim quote recorded.</p>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 md:flex-col md:items-end">
                        <RequirementStatusBadge status="confirmed" />
                        {onUpdateRequirement && (
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            aria-label={`Edit requirement ${item.title}`}
                            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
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
        /* Unclear requirements — Clean amber-accented clarification list */
        <div className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-card)]">
          <ul role="list" className="divide-y divide-border-default">
            {items.map((item, index) => {
              const isEditing = editingId === item.id
              const wasEdited = isEdited(item, index)

              return (
                <li
                  key={item.id}
                  className={`border-l-[3px] p-5 transition-colors hover:bg-subtle/25 ${leftRail}`}
                >
                  {isEditing ? (
                    renderEditForm(item)
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold tracking-[-0.01em] text-ink">
                            {item.title}
                          </h3>
                          {wasEdited && (
                            <span className="rounded-md border border-border-strong bg-subtle px-2 py-0.5 text-sm text-ink-secondary">
                              Edited
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.category && <CategoryTag label={item.category} />}
                          <RequirementStatusBadge status="unclear" />
                        </div>
                      </div>

                      <dl className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                          <dt className="text-sm font-medium text-ink">What is unclear</dt>
                          <dd className="mt-1 text-base leading-relaxed text-ink-secondary">
                            {item.description}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-sm font-medium text-ink">
                            Why clarification is needed
                          </dt>
                          <dd className="mt-1 text-base leading-relaxed text-ink-secondary">
                            {item.reason || 'Additional detail is needed to finalize this scope.'}
                          </dd>
                        </div>
                      </dl>

                      {item.evidence?.quote && (
                        <blockquote className="mt-3.5 border-l-2 border-unclear-border pl-3.5 text-sm leading-relaxed text-ink-secondary">
                          <span className="font-medium text-ink">Client wrote: </span>
                          <span className="italic">&ldquo;{item.evidence.quote}&rdquo;</span>
                        </blockquote>
                      )}

                      {onUpdateRequirement && (
                        <div className="mt-3.5 flex justify-end border-t border-border-default pt-2.5">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            aria-label={`Edit requirement ${item.title}`}
                            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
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
        </div>
      ) : (
        /* Missing requirements — Clean red-accented gap register */
        <div className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-card)]">
          <ul role="list" className="divide-y divide-border-default">
            {items.map((item, index) => {
              const isEditing = editingId === item.id
              const wasEdited = isEdited(item, index)

              return (
                <li
                  key={item.id}
                  className={`border-l-[3px] p-5 transition-colors hover:bg-subtle/25 ${leftRail}`}
                >
                  {isEditing ? (
                    renderEditForm(item)
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold tracking-[-0.01em] text-ink">
                            {item.title}
                          </h3>
                          {wasEdited && (
                            <span className="rounded-md border border-border-strong bg-subtle px-2 py-0.5 text-sm text-ink-secondary">
                              Edited
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.category && <CategoryTag label={item.category} />}
                          <RequirementStatusBadge status="missing" />
                        </div>
                      </div>

                      <dl className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                          <dt className="text-sm font-medium text-ink">
                            What information is missing
                          </dt>
                          <dd className="mt-1 text-base leading-relaxed text-ink-secondary">
                            {item.description}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-sm font-medium text-ink">Why it matters</dt>
                          <dd className="mt-1 text-base leading-relaxed text-ink-secondary">
                            {item.reason || 'Affects project scope, effort, or delivery decisions.'}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border-default pt-2.5">
                        <span className="text-sm text-ink-muted">Needs client confirmation</span>
                        {onUpdateRequirement && (
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            aria-label={`Edit requirement ${item.title}`}
                            className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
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
