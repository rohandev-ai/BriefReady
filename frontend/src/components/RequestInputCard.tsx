import {
  useId,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from 'react'
import { AlertCircle, ArrowUp, Info, Loader2 } from 'lucide-react'
import { AnalysisLoadingPanel } from './AnalysisLoadingPanel.tsx'

const EXAMPLE_PLACEHOLDER = `Paste a client message, email, or call notes here…

Example: "Hey team, we need a redesign of our website before our Q3 launch. It should feel modern and faster on mobile, with a way for clients to book consultations and pay a deposit online. We also want to update case studies ourselves and maybe connect it to our CRM later. Budget is flexible—can you share a plan?"`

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
    label: 'College app',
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
  onCancel?: () => void
  onPreviewFixture?: () => void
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
  onCancel,
  onPreviewFixture,
}: RequestInputCardProps) {
  const headingId = useId()
  const textareaId = useId()
  const helperId = useId()
  const errorId = useId()

  const trimmedLength = value.trim().length
  const describedBy = error ? `${helperId} ${errorId}` : helperId
  const isNearLimit = value.length >= maxLength * 0.9

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isLoading) return
    onSubmit()
  }

  const handleTextChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    onChange(event.target.value)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      if (!isLoading) onSubmit()
    }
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
      className="br-enter br-delay-2 w-full scroll-mt-20 px-4 pb-12 sm:px-8 sm:pb-14 lg:px-12"
    >
      <div className="w-full">
        {/* ChatGPT / Claude / Gemini inspired floating prompt composer */}
        <div className="overflow-hidden rounded-2xl border border-border-default bg-surface shadow-[var(--shadow-elevated)] transition-colors focus-within:border-border-strong">
          <form
            noValidate
            onSubmit={handleFormSubmit}
            aria-labelledby={headingId}
            aria-busy={isLoading}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default bg-sidebar px-4 py-2.5 sm:px-5">
              <h2 id={headingId} className="text-sm font-medium text-ink">
                Client request
              </h2>

              <div className="flex flex-wrap items-center gap-1.5 text-sm">
                <span className="text-ink-muted">Try an example:</span>
                {EXAMPLE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleApplyPreset(preset.text)}
                    className="cursor-pointer rounded-full border border-border-default bg-surface px-3 py-0.5 text-sm text-ink-secondary transition-colors hover:border-border-strong hover:bg-subtle hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-4 pt-4 pb-2 sm:px-5">
              <label htmlFor={textareaId} className="visually-hidden">
                Original client project request
              </label>
              <p id={helperId} className="visually-hidden">
                Paste the client message or notes, minimum {minLength} non-space characters. Press
                Control or Command plus Enter to submit.
              </p>
              <textarea
                ref={textareaRef}
                id={textareaId}
                name="clientRequest"
                value={value}
                onChange={handleTextChange}
                onKeyDown={handleKeyDown}
                maxLength={maxLength}
                required
                readOnly={isLoading}
                rows={7}
                aria-invalid={error ? 'true' : 'false'}
                aria-describedby={describedBy}
                placeholder={EXAMPLE_PLACEHOLDER}
                className={`min-h-[12.5rem] w-full resize-y border-0 bg-transparent p-0 text-base leading-[1.68] text-ink placeholder:text-ink-muted/80 focus:outline-none ${
                  isLoading ? 'cursor-wait opacity-70' : ''
                }`}
              />

              {error && (
                <p
                  id={errorId}
                  role="alert"
                  className="mt-2 mb-2 flex items-start gap-2 rounded-xl border border-error-border bg-error-bg px-3.5 py-2.5 text-sm font-medium text-error"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </p>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-border-default bg-sidebar/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
                <span
                  aria-live="off"
                  className={`font-mono text-xs tabular-nums ${
                    isNearLimit ? 'font-medium text-unclear' : ''
                  }`}
                >
                  {value.length.toLocaleString()} / {maxLength.toLocaleString()}
                </span>

                {trimmedLength > 0 && trimmedLength < minLength && (
                  <span className="text-sm text-ink-secondary tabular-nums">
                    {minLength - trimmedLength} more characters needed
                  </span>
                )}

                {value.length > 0 && (
                  <button
                    type="button"
                    onClick={onClear}
                    disabled={isLoading}
                    className="cursor-pointer text-sm text-ink-muted underline-offset-2 transition-colors hover:text-ink hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Clear
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                <span
                  className="hidden items-center gap-1 text-xs text-ink-muted sm:inline-flex"
                  aria-hidden="true"
                >
                  <kbd className="rounded border border-border-default bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary">
                    Ctrl/⌘
                  </kbd>
                  <span>+</span>
                  <kbd className="rounded border border-border-default bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary">
                    Enter
                  </kbd>
                </span>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-medium text-accent-fg transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.99] disabled:cursor-wait disabled:opacity-70 sm:w-auto"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Analyzing…</span>
                    </>
                  ) : (
                    <>
                      <span>Analyze request</span>
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Clean helper strip right below composer */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 px-1 text-sm text-ink-muted">
          <p>Grounded strictly in verbatim quotes · Stateless — nothing stored</p>
          {onPreviewFixture && (
            <button
              type="button"
              onClick={onPreviewFixture}
              className="cursor-pointer font-medium text-ink-secondary underline decoration-border-strong underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
            >
              Open sample analysis workspace →
            </button>
          )}
        </div>

        {isLoading && (
          <div className="mt-5">
            <AnalysisLoadingPanel onCancel={onCancel} />
          </div>
        )}

        {!isLoading && notice && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-border-strong bg-surface px-4 py-3 text-sm text-ink-secondary"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
            <p className="leading-relaxed">{notice}</p>
          </div>
        )}

        {!isLoading && apiError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-error-border bg-error-bg px-4 py-3 text-sm text-error"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p className="leading-relaxed font-medium">{apiError}</p>
          </div>
        )}
      </div>
    </section>
  )
}
