import { useId, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import {
  getOriginalRequestCharacterLabel,
  getOriginalRequestToggleLabel,
  hasOriginalRequestText,
} from '../../utils/originalRequest.ts'

interface OriginalRequestSectionProps {
  /** Exact canonical `original_request` string — displayed verbatim and read-only. */
  originalRequest: string
}

export function OriginalRequestSection({ originalRequest }: OriginalRequestSectionProps) {
  const [expanded, setExpanded] = useState(false)
  const headingId = useId()
  const contentId = useId()

  const hasText = hasOriginalRequestText(originalRequest)
  const toggleLabel = getOriginalRequestToggleLabel(expanded)
  const characterLabel = getOriginalRequestCharacterLabel(originalRequest)

  return (
    <section
      id="original-request"
      aria-labelledby={headingId}
      className="scroll-mt-20 rounded-xl border border-border-default bg-subtle/60 p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={headingId} className="text-base font-semibold tracking-[-0.01em] text-ink">
              Original client request
            </h2>
            <span className="rounded-md border border-border-default bg-surface px-2 py-0.5 text-sm text-ink-muted">
              Read-only input
            </span>
          </div>
          <p className="mt-1 text-sm text-ink-secondary">
            Exact text submitted — unchanged during editing and reset.
          </p>
        </div>

        <span aria-live="off" className="shrink-0 font-mono text-xs text-ink-muted tabular-nums">
          {characterLabel}
        </span>
      </div>

      {!hasText ? (
        <p className="mt-3.5 rounded-lg border border-dashed border-border-strong bg-surface/60 px-4 py-3.5 text-sm text-ink-muted">
          No original client request text was provided.
        </p>
      ) : (
        <div className="mt-3.5">
          <div
            id={contentId}
            className="min-w-0 rounded-lg border border-border-default bg-surface px-4 py-3 text-base leading-[1.68] text-ink-secondary"
          >
            {expanded ? (
              <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                {originalRequest}
              </p>
            ) : (
              <p className="line-clamp-2 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                {originalRequest}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-controls={contentId}
            className="mt-2.5 inline-flex min-h-8 cursor-pointer items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
          >
            <span>{toggleLabel}</span>
            {expanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </section>
  )
}
