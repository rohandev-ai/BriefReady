import { useId, useState } from 'react'
import { ChevronDown, ChevronUp, FileText } from 'lucide-react'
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
      className="br-surface-transition scroll-mt-24 rounded-xl border border-border-default border-l-[3px] border-l-accent bg-subtle p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-border-default bg-surface text-accent"
            aria-hidden="true"
          >
            <FileText className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id={headingId}
                className="font-display text-xl font-semibold tracking-[-0.015em] text-ink"
              >
                Original client request
              </h2>
              <span className="inline-flex shrink-0 items-center rounded-[8px] border border-border-default bg-surface px-2.5 py-0.5 text-sm font-medium text-ink-secondary">
                Read-only input
              </span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-ink-secondary [text-wrap:pretty]">
              Exact text submitted — unchanged during editing and reset.
            </p>
          </div>
        </div>

        <span
          aria-live="off"
          className="inline-flex min-h-7 shrink-0 items-center rounded-[8px] border border-border-default bg-surface px-2.5 py-0.5 text-sm font-medium text-ink-secondary tabular-nums"
        >
          {characterLabel}
        </span>
      </div>

      {!hasText ? (
        <p className="mt-4 rounded-[10px] border border-dashed border-border-strong bg-surface/70 px-4 py-4 text-base text-ink-muted">
          No original client request text was provided.
        </p>
      ) : (
        <div className="mt-4">
          <div
            id={contentId}
            className="min-w-0 rounded-[10px] border border-border-default bg-surface px-4 py-3.5 text-base leading-[1.68] text-ink-secondary"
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
            className="mt-3 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border-default bg-surface px-3.5 py-1.5 text-sm font-medium text-ink transition-colors hover:border-border-strong hover:bg-canvas"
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
