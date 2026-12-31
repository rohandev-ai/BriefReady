import { useId, type ChangeEvent, type FormEvent, type RefObject } from 'react'
import { AlertCircle, ArrowRight, Info, Loader2, RotateCcw } from 'lucide-react'
import { AnalysisLoadingPanel } from './AnalysisLoadingPanel.tsx'

const EXAMPLE_PLACEHOLDER = `Example:
"Hey team, we need a redesign of our website before our Q3 launch. It should feel modern and faster on mobile, with a way for clients to book consultations and pay a deposit online. We also want to update case studies ourselves and maybe connect it to our CRM later. Budget is flexible if it's worth it—can you share a plan and timeline?"`

interface ExamplePreset {
  label: string
  text: string
}

const EXAMPLE_PRESETS: readonly ExamplePreset[] = [
  {
    label: 'E-commerce store',
    text: 'Build a responsive e-commerce website for my clothing brand. Customers should be able to browse products, view product details, add items to a shopping cart, and contact us. I want a clean modern design that works well on mobile phones. We have not decided on the payment provider, delivery partners, budget, or launch date.',
  },
  {
    label: 'Bakery website',
    text: 'We need a website for our bakery with a homepage, about page, menu, and contact page. It should feel warm and inviting and make our location and contact info easy to find. We will provide our logo, though we still need to decide who writes the text and shoots product photos.',
  },
  {
    label: 'Mobile app',
    text: 'Create a mobile app for our college covering events, announcements, academic updates, and notifications on Android and iOS. Students should have a simple, modern interface. We have not finalized login methods or who will publish updates.',
  },
]

interface RequestInputCardProps {
  value: string
  maxLength: number
  minLength: number
  error: string | null
  apiError?: string | null
  notice: string | null
  isLoading?: boolean
  textareaRef: RefObject<HTMLTextAreaElement | null>
  onChange: (value: string) => void
  onClear: () => void
  onSubmit: () => void
}

export function RequestInputCard({
  value,
  maxLength,
  minLength,
  error,
  apiError = null,
  notice,
  isLoading = false,
  textareaRef,
  onChange,
  onClear,
  onSubmit,
}: RequestInputCardProps) {
  const headingId = useId()
  const textareaId = useId()
  const helperId = useId()
  const errorId = useId()

  const trimmedLength = value.trim().length
  const describedBy = error ? `${helperId} ${errorId}` : helperId
  const isNearLimit = value.length >= maxLength * 0.9
  const fillPercent = Math.min(100, Math.round((value.length / maxLength) * 100))

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isLoading) return
    onSubmit()
  }

  const handleTextChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    onChange(event.target.value)
  }

  const handleApplyPreset = (text: string) => {
    if (isLoading) return
    onChange(text)
    textareaRef.current?.focus()
  }

  return (
    <section
      id="request-input"
      aria-labelledby={headingId}
      className="br-enter br-delay-3 mx-auto w-full max-w-6xl scroll-mt-24 px-4 py-12 sm:px-6 sm:py-16"
    >
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2
            id={headingId}
            className="font-display text-2xl font-bold tracking-[-0.025em] text-ink"
          >
            Paste the original client request
          </h2>
          <p id={helperId} className="mt-1.5 max-w-[58ch] text-base leading-relaxed text-ink-secondary">
            Submit an email, chat message, or project note (minimum {minLength} non-space
            characters).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-ink-muted">Examples:</span>
          {EXAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={isLoading}
              onClick={() => handleApplyPreset(preset.text)}
              className="inline-flex min-h-9 cursor-pointer items-center rounded-[10px] border border-border-default bg-surface px-3 py-1.5 text-sm font-medium text-ink-secondary transition-[border-color,color,background-color,transform] duration-150 hover:-translate-y-[1px] hover:border-accent-border hover:bg-accent-subtle hover:text-accent active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="br-surface-transition overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-elevated)]">
        <div className="h-[3px] w-full bg-accent" aria-hidden="true" />

        <form
          noValidate
          onSubmit={handleFormSubmit}
          aria-labelledby={headingId}
          aria-busy={isLoading}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default bg-subtle px-5 py-3 sm:px-6">
            <span className="text-sm font-medium text-ink-secondary">Client request</span>
            {value.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                disabled={isLoading}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[8px] border border-border-default bg-surface px-3 py-1 text-sm font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>

          <div className="p-4 sm:p-6">
            <label htmlFor={textareaId} className="visually-hidden">
              Original client project request
            </label>
            <textarea
              ref={textareaRef}
              id={textareaId}
              name="clientRequest"
              value={value}
              onChange={handleTextChange}
              maxLength={maxLength}
              required
              readOnly={isLoading}
              rows={9}
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={describedBy}
              placeholder={EXAMPLE_PLACEHOLDER}
              className={`min-h-[14rem] w-full resize-y rounded-[10px] border bg-canvas px-4 py-3.5 text-base leading-[1.65] text-ink transition-colors placeholder:text-ink-muted focus:bg-surface ${
                error
                  ? 'border-error-border hover:border-error focus:border-error'
                  : 'border-border-default hover:border-border-strong focus:border-accent-interactive'
              } ${isLoading ? 'cursor-wait opacity-75' : ''}`}
            />

            {error && (
              <p
                id={errorId}
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-[10px] border border-error-border bg-error-bg px-3.5 py-2.5 text-sm font-medium text-error"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}
          </div>

          <div className="border-t border-border-default bg-subtle px-5 py-3.5 sm:px-6">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-ink-muted">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-16 overflow-hidden rounded-full bg-border-default"
                  >
                    <span
                      className={`block h-full rounded-full transition-[width] duration-150 ${
                        isNearLimit ? 'bg-unclear-accent' : 'bg-accent'
                      }`}
                      style={{ width: `${fillPercent}%` }}
                    />
                  </span>
                  <span
                    aria-live="off"
                    className={`tabular-nums ${
                      isNearLimit ? 'font-medium text-unclear' : 'text-ink-secondary'
                    }`}
                  >
                    {value.length.toLocaleString()} / {maxLength.toLocaleString()} characters
                  </span>
                </div>

                {trimmedLength > 0 && trimmedLength < minLength && (
                  <span className="text-ink-secondary tabular-nums">
                    ({minLength - trimmedLength} more needed)
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-accent px-6 py-2.5 text-sm font-semibold text-accent-fg shadow-[var(--shadow-card)] transition-[background-color,box-shadow,transform] duration-150 hover:-translate-y-[1px] hover:bg-accent-hover hover:shadow-[var(--shadow-hover)] active:translate-y-0 active:scale-[0.99] disabled:cursor-wait disabled:opacity-75 disabled:hover:translate-y-0 disabled:hover:bg-accent sm:w-auto"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Analyzing Request…</span>
                  </>
                ) : (
                  <>
                    <span>Analyze Request</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {isLoading && (
        <div className="mt-5">
          <AnalysisLoadingPanel />
        </div>
      )}

      {!isLoading && notice && (
        <div
          role="status"
          aria-live="polite"
          className="mt-4 flex items-start gap-3 rounded-[10px] border border-accent-border bg-accent-subtle px-4 py-3 text-sm text-ink"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-interactive" aria-hidden="true" />
          <p className="leading-relaxed">{notice}</p>
        </div>
      )}

      {!isLoading && apiError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-[10px] border border-error-border bg-error-bg px-4 py-3 text-sm text-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="leading-relaxed font-medium">{apiError}</p>
        </div>
      )}
    </section>
  )
}
