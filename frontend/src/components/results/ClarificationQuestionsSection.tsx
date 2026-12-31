import { useId, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react'
import { AlertCircle, Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import type { ClarificationQuestion, PriorityLevel } from '../../types/analysis.ts'
import { formatClarificationQuestions } from '../../utils/formatBrief.ts'
import { CopyButton } from './CopyButton.tsx'
import { SectionHeader } from './SectionHeader.tsx'
import { CategoryTag, PriorityBadge } from './StatusBadge.tsx'

export interface NewQuestionInput {
  question: string
  priority: PriorityLevel
  related_area?: string
  context?: string
}

interface ClarificationQuestionsSectionProps {
  items: ClarificationQuestion[]
  originalItems?: ClarificationQuestion[]
  onUpdateQuestion?: (id: string, nextQuestion: string) => void
  onAddQuestion?: (input: NewQuestionInput) => void
  onRemoveQuestion?: (id: string) => void
}

const PRIORITY_CHOICES: readonly { value: PriorityLevel; label: string }[] = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

export function ClarificationQuestionsSection({
  items,
  originalItems,
  onUpdateQuestion,
  onAddQuestion,
  onRemoveQuestion,
}: ClarificationQuestionsSectionProps) {
  const headingId = 'clarification-questions-heading'
  const addQuestionInputId = useId()
  const addAreaInputId = useId()
  const addContextInputId = useId()
  const addErrorId = useId()

  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftText, setDraftText] = useState('')
  const [draftError, setDraftError] = useState<string | null>(null)

  const [isAdding, setIsAdding] = useState(false)
  const [newQuestionText, setNewQuestionText] = useState('')
  const [newPriority, setNewPriority] = useState<PriorityLevel>('medium')
  const [newArea, setNewArea] = useState('')
  const [newContext, setNewContext] = useState('')
  const [addError, setAddError] = useState<string | null>(null)

  const originalIdSet = new Set((originalItems ?? []).map((entry) => entry.id))

  const startEdit = (item: ClarificationQuestion) => {
    setIsAdding(false)
    setAddError(null)
    setEditingId(item.id)
    setDraftText(item.question)
    setDraftError(null)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setDraftText('')
    setDraftError(null)
  }

  const handleDraftChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setDraftText(event.target.value)
    if (draftError && event.target.value.trim().length > 0) {
      setDraftError(null)
    }
  }

  const commitSave = (id: string) => {
    const trimmed = draftText.trim()
    if (!trimmed) {
      setDraftError('Question text cannot be empty.')
      return
    }
    onUpdateQuestion?.(id, trimmed)
    setEditingId(null)
    setDraftText('')
    setDraftError(null)
  }

  const handleSave = (event: FormEvent<HTMLFormElement>, id: string) => {
    event.preventDefault()
    commitSave(id)
  }

  const handleEditKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>, id: string) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      cancelEdit()
    } else if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      commitSave(id)
    }
  }

  const openAddForm = () => {
    cancelEdit()
    setIsAdding(true)
    setAddError(null)
  }

  const cancelAddForm = () => {
    setIsAdding(false)
    setNewQuestionText('')
    setNewPriority('medium')
    setNewArea('')
    setNewContext('')
    setAddError(null)
  }

  const commitAddQuestion = () => {
    const trimmedQuestion = newQuestionText.trim()
    if (!trimmedQuestion) {
      setAddError('Enter a clarification question before adding.')
      return
    }

    onAddQuestion?.({
      question: trimmedQuestion,
      priority: newPriority,
      related_area: newArea.trim() || undefined,
      context: newContext.trim() || undefined,
    })

    cancelAddForm()
  }

  const handleAddSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    commitAddQuestion()
  }

  const handleAddKeyDown = (event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      cancelAddForm()
    } else if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      commitAddQuestion()
    }
  }

  const isQuestionEdited = (item: ClarificationQuestion): boolean => {
    if (!originalItems) return false
    const original = originalItems.find((entry) => entry.id === item.id)
    return Boolean(original && original.question !== item.question)
  }

  const isCustomQuestion = (item: ClarificationQuestion): boolean =>
    Boolean(originalItems) && !originalIdSet.has(item.id)

  return (
    <section id="clarification-questions" aria-labelledby={headingId} className="scroll-mt-20">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <SectionHeader
            headingId={headingId}
            title="Clarification questions"
            description="Edit generated questions or add your own before sending to the client."
            count={items.length}
            countLabel={items.length === 1 ? 'question' : 'questions'}
          />
        </div>
        <div className="no-print flex shrink-0 flex-wrap items-center gap-2">
          {items.length > 0 && (
            <CopyButton
              getText={() => formatClarificationQuestions(items)}
              ariaLabel="Copy all clarification questions"
              label="Copy all"
              variant="secondary"
            />
          )}
          {onAddQuestion && !isAdding && (
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add question</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline composer to add a custom clarification question */}
      {isAdding && onAddQuestion && (
        <form
          onSubmit={handleAddSubmit}
          noValidate
          className="no-print mb-4 rounded-xl border border-border-strong bg-surface p-5 shadow-[var(--shadow-card)]"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-ink">Add clarification question</h3>
            <span className="text-xs text-ink-muted">Ctrl/⌘ + Enter to add</span>
          </div>

          <div className="mt-3.5 flex flex-col gap-3.5">
            <div>
              <label
                htmlFor={addQuestionInputId}
                className="mb-1 block text-sm font-medium text-ink-secondary"
              >
                Question
              </label>
              <textarea
                id={addQuestionInputId}
                value={newQuestionText}
                onChange={(event) => {
                  setNewQuestionText(event.target.value)
                  if (addError && event.target.value.trim().length > 0) {
                    setAddError(null)
                  }
                }}
                onKeyDown={handleAddKeyDown}
                rows={2}
                autoFocus
                placeholder="e.g., Who will provide final brand assets and approve design milestones?"
                aria-invalid={addError ? 'true' : 'false'}
                aria-describedby={addError ? addErrorId : undefined}
                className={`min-h-[4.5rem] w-full resize-y rounded-lg border bg-canvas px-3.5 py-2.5 text-base leading-relaxed text-ink placeholder:text-ink-muted/80 transition-colors focus:bg-surface ${
                  addError
                    ? 'border-error-border focus:border-error'
                    : 'border-border-strong focus:border-ink'
                }`}
              />
              {addError && (
                <p
                  id={addErrorId}
                  role="alert"
                  className="mt-2 flex items-center gap-1.5 text-sm font-medium text-error"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{addError}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              <div>
                <span className="mb-1 block text-sm font-medium text-ink-secondary">Priority</span>
                <div
                  role="radiogroup"
                  aria-label="Question priority"
                  className="inline-flex w-full items-center rounded-lg border border-border-default bg-subtle p-0.5"
                >
                  {PRIORITY_CHOICES.map(({ value, label }) => {
                    const selected = newPriority === value
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setNewPriority(value)}
                        className={`flex-1 cursor-pointer rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                          selected
                            ? 'bg-surface text-ink shadow-[var(--shadow-card)]'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        {label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor={addAreaInputId}
                  className="mb-1 block text-sm font-medium text-ink-secondary"
                >
                  Topic <span className="font-normal text-ink-muted">(optional)</span>
                </label>
                <input
                  id={addAreaInputId}
                  type="text"
                  value={newArea}
                  onChange={(event) => setNewArea(event.target.value)}
                  onKeyDown={handleAddKeyDown}
                  placeholder="e.g., Timeline, Billing, Content"
                  className="w-full rounded-lg border border-border-default bg-canvas px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/80 transition-colors focus:border-border-strong focus:bg-surface"
                />
              </div>

              <div>
                <label
                  htmlFor={addContextInputId}
                  className="mb-1 block text-sm font-medium text-ink-secondary"
                >
                  Why it matters <span className="font-normal text-ink-muted">(optional)</span>
                </label>
                <input
                  id={addContextInputId}
                  type="text"
                  value={newContext}
                  onChange={(event) => setNewContext(event.target.value)}
                  onKeyDown={handleAddKeyDown}
                  placeholder="Short note on scope or delivery impact"
                  className="w-full rounded-lg border border-border-default bg-canvas px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/80 transition-colors focus:border-border-strong focus:bg-surface"
                />
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-end gap-2 border-t border-border-default pt-3.5">
            <button
              type="button"
              onClick={cancelAddForm}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border-default bg-surface px-3.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Cancel</span>
            </button>
            <button
              type="submit"
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-accent px-4 py-1.5 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add question</span>
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong bg-surface/60 px-5 py-6 text-base text-ink-muted">
          No clarification questions yet. Use &ldquo;Add question&rdquo; above to capture one for
          the client.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-card)]">
          <ol role="list" className="divide-y divide-border-default">
            {items.map((item, index) => {
              const isEditing = editingId === item.id
              const wasEdited = isQuestionEdited(item)
              const isAdded = isCustomQuestion(item)
              const inputId = `edit-question-${item.id}`
              const errorId = `edit-question-error-${item.id}`

              return (
                <li
                  key={item.id}
                  className="flex items-start gap-4 p-5 transition-colors hover:bg-subtle/25 sm:px-6"
                >
                  <span
                    className="mt-0.5 shrink-0 font-mono text-sm font-medium text-ink-muted tabular-nums"
                    aria-hidden="true"
                  >
                    Q{index + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <form onSubmit={(event) => handleSave(event, item.id)} noValidate>
                        <label htmlFor={inputId} className="visually-hidden">
                          Edit clarification question {index + 1}
                        </label>
                        <textarea
                          id={inputId}
                          value={draftText}
                          onChange={handleDraftChange}
                          onKeyDown={(event) => handleEditKeyDown(event, item.id)}
                          rows={3}
                          autoFocus
                          aria-invalid={draftError ? 'true' : 'false'}
                          aria-describedby={draftError ? errorId : undefined}
                          className={`min-h-[5.5rem] w-full resize-y rounded-lg border bg-canvas px-3.5 py-2.5 text-base leading-relaxed text-ink transition-colors focus:bg-surface ${
                            draftError
                              ? 'border-error-border focus:border-error'
                              : 'border-border-strong focus:border-ink'
                          }`}
                        />

                        {draftError && (
                          <p
                            id={errorId}
                            role="alert"
                            className="mt-2 flex items-center gap-1.5 text-sm font-medium text-error"
                          >
                            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{draftError}</span>
                          </p>
                        )}

                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.related_area && <CategoryTag label={item.related_area} />}
                            <PriorityBadge level={item.priority} />
                          </div>
                          <div className="flex items-center gap-2">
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
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                          <p className="text-base font-medium leading-[1.65] text-ink">
                            {item.question}
                          </p>
                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            {isAdded && (
                              <span className="rounded-md border border-confirmed-border bg-confirmed-bg px-2 py-0.5 text-xs font-medium text-confirmed">
                                Added
                              </span>
                            )}
                            {wasEdited && (
                              <span className="rounded-md border border-border-strong bg-subtle px-2 py-0.5 text-xs text-ink-secondary">
                                Edited
                              </span>
                            )}
                            <PriorityBadge level={item.priority} />
                          </div>
                        </div>

                        {item.context && (
                          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                            <span className="font-medium text-ink">Why this matters: </span>
                            {item.context}
                          </p>
                        )}

                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border-default pt-3">
                          <div>
                            {item.related_area ? (
                              <CategoryTag label={item.related_area} />
                            ) : (
                              <span />
                            )}
                          </div>
                          <div className="no-print flex items-center gap-1">
                            <CopyButton
                              getText={() => item.question}
                              ariaLabel={`Copy clarification question ${index + 1}`}
                              label="Copy"
                            />
                            {onUpdateQuestion && (
                              <button
                                type="button"
                                onClick={() => startEdit(item)}
                                aria-label={`Edit clarification question ${index + 1}`}
                                className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                            )}
                            {isAdded && onRemoveQuestion && (
                              <button
                                type="button"
                                onClick={() => onRemoveQuestion(item.id)}
                                aria-label={`Remove added question ${index + 1}`}
                                className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-sm text-ink-muted transition-colors hover:bg-error-bg hover:text-error"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Remove</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </section>
  )
}
