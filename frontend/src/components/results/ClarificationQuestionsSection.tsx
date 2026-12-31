import { useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react'
import { AlertCircle, Check, Pencil, X } from 'lucide-react'
import type { ClarificationQuestion } from '../../types/analysis.ts'
import { formatClarificationQuestions } from '../../utils/formatBrief.ts'
import { CopyButton } from './CopyButton.tsx'
import { SectionHeader } from './SectionHeader.tsx'
import { CategoryTag, PriorityBadge } from './StatusBadge.tsx'

interface ClarificationQuestionsSectionProps {
  items: ClarificationQuestion[]
  originalItems?: ClarificationQuestion[]
  onUpdateQuestion?: (id: string, nextQuestion: string) => void
}

export function ClarificationQuestionsSection({
  items,
  originalItems,
  onUpdateQuestion,
}: ClarificationQuestionsSectionProps) {
  const headingId = 'clarification-questions-heading'
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftText, setDraftText] = useState('')
  const [draftError, setDraftError] = useState<string | null>(null)

  const startEdit = (item: ClarificationQuestion) => {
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

  const isQuestionEdited = (item: ClarificationQuestion, index: number): boolean => {
    if (!originalItems) return false
    const original = originalItems.find((entry) => entry.id === item.id) ?? originalItems[index]
    return Boolean(original && original.question !== item.question)
  }

  return (
    <section id="clarification-questions" aria-labelledby={headingId} className="scroll-mt-20">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <SectionHeader
            headingId={headingId}
            title="Clarification questions"
            description="Numbered questions ready to refine and send directly to the client."
            count={items.length}
            countLabel={items.length === 1 ? 'question' : 'questions'}
          />
        </div>
        {items.length > 0 && (
          <div className="no-print shrink-0">
            <CopyButton
              getText={() => formatClarificationQuestions(items)}
              ariaLabel="Copy all clarification questions"
              label="Copy all"
              variant="secondary"
            />
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong bg-surface/60 px-5 py-6 text-base text-ink-muted">
          No clarification questions generated.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-card)]">
          <ol role="list" className="divide-y divide-border-default">
            {items.map((item, index) => {
              const isEditing = editingId === item.id
              const wasEdited = isQuestionEdited(item, index)
              const inputId = `edit-question-${item.id}`
              const errorId = `edit-question-error-${item.id}`

              return (
                <li
                  key={item.id}
                  className="flex items-start gap-4 p-5 transition-colors hover:bg-subtle/25 sm:p-6"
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
                          <p className="max-w-[64ch] text-base font-medium leading-[1.65] text-ink">
                            {item.question}
                          </p>
                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            {wasEdited && (
                              <span className="rounded-md border border-border-strong bg-subtle px-2 py-0.5 text-sm text-ink-secondary">
                                Edited
                              </span>
                            )}
                            <PriorityBadge level={item.priority} />
                          </div>
                        </div>

                        {item.context && (
                          <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-ink-secondary">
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
