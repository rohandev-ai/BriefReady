import { useEffect, useState } from 'react'

const LOADING_STAGES = [
  'Reading your request',
  'Identifying requirements',
  'Checking assumptions',
  'Preparing clarification questions',
  'Building your project brief',
] as const

/**
 * Calm, editorial loading workspace.
 * Cycles honest descriptive labels without fake numerical percentages or
 * fabricated stage-completion claims.
 */
interface AnalysisLoadingPanelProps {
  onCancel?: () => void
}

export function AnalysisLoadingPanel({ onCancel }: AnalysisLoadingPanelProps) {
  const [activeStage, setActiveStage] = useState(0)

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveStage((prev) => (prev + 1) % LOADING_STAGES.length)
    }, 2400)
    return () => {
      window.clearInterval(interval)
    }
  }, [])

  return (
    <div
      role="status"
      aria-live="polite"
      className="br-enter overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-card)]"
    >
      <div className="br-loading-track h-[2px] w-full" aria-hidden="true">
        <div className="br-loading-bar" />
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="font-display text-xl font-medium tracking-[-0.015em] text-ink">
              Understanding your project…
            </p>
            <p
              key={activeStage}
              className="br-stage-transition mt-1 text-sm text-ink-secondary"
            >
              {LOADING_STAGES[activeStage]}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-sm text-ink-muted">Usually takes a few seconds</p>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="cursor-pointer rounded-md border border-border-default bg-surface px-2.5 py-1 text-sm font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
              >
                Cancel
              </button>
            )}
          </div>
        </div>

        {/* Quiet monochrome skeleton preview */}
        <div
          className="mt-5 grid grid-cols-2 gap-3 border-t border-border-default pt-5 sm:grid-cols-4"
          aria-hidden="true"
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="rounded-lg border border-border-default bg-canvas/60 p-3.5">
              <div className="br-skeleton h-3 w-16 rounded" />
              <div className="br-skeleton mt-3 h-6 w-9 rounded" />
            </div>
          ))}
        </div>

        <div className="mt-3 rounded-lg border border-border-default bg-canvas/50 p-4" aria-hidden="true">
          <div className="br-skeleton h-3.5 w-44 rounded" />
          <div className="br-skeleton mt-2.5 h-3 w-full rounded" />
          <div className="br-skeleton mt-2 h-3 w-4/5 rounded" />
        </div>
      </div>
    </div>
  )
}
