import { useEffect, useState } from 'react'

const LOADING_STAGES = [
  'Reading your request',
  'Identifying requirements',
  'Checking assumptions',
  'Preparing clarification questions',
  'Building your project brief',
] as const

/**
 * Polished animated analysis loading workspace.
 *
 * Shows rotating descriptive workflow labels, an orbiting central indicator,
 * an indeterminate purple/pink highlight bar, and skeleton previews of the
 * upcoming analysis sections — without fake percentages or fabricated stage
 * completion claims.
 */
export function AnalysisLoadingPanel() {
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
      className="br-enter overflow-hidden rounded-xl border border-accent-border bg-surface shadow-[var(--shadow-elevated)]"
    >
      {/* Indeterminate purple-to-pink moving highlight track */}
      <div className="br-loading-track h-1 w-full" aria-hidden="true">
        <div className="br-loading-bar" />
      </div>

      <div className="p-5 sm:p-7">
        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            {/* Central orbiting analysis indicator */}
            <div
              aria-hidden="true"
              className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent-subtle"
            >
              <span className="br-spin-ring absolute inset-1 rounded-full border border-accent-border border-t-accent" />
              <span className="br-orbit-reverse absolute inset-2.5 rounded-full border border-dashed border-pink/55" />
              <span className="br-spin-ring absolute inset-0">
                <span className="absolute -top-0.5 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-pink" />
              </span>
              <span className="h-2.5 w-2.5 rounded-full bg-accent" />
            </div>

            <div className="min-w-0">
              <p className="font-display text-xl font-bold tracking-[-0.02em] text-ink sm:text-[1.375rem]">
                Understanding your project...
              </p>
              <p
                key={activeStage}
                className="br-stage-transition mt-1 text-base font-medium text-accent-interactive"
              >
                {LOADING_STAGES[activeStage]}
              </p>
            </div>
          </div>

          <p className="text-sm text-ink-muted">
            Waiting for analysis response · Usually takes a few seconds
          </p>
        </div>

        {/* Descriptive stage preview (no fake checkmarks or percentage) */}
        <ol
          aria-label="What BriefReady prepares"
          className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5"
        >
          {LOADING_STAGES.map((label, index) => {
            const isCurrent = index === activeStage
            return (
              <li
                key={label}
                className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-sm transition-colors duration-200 ${
                  isCurrent
                    ? 'border-accent-border bg-accent-subtle font-medium text-ink'
                    : 'border-border-default bg-subtle/60 text-ink-muted'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full transition-colors duration-200 ${
                    isCurrent ? 'bg-pink' : 'bg-border-strong'
                  }`}
                />
                <span className="truncate">{label}</span>
              </li>
            )
          })}
        </ol>

        {/* Animated skeleton preview: overview metrics */}
        <div
          className="mt-6 grid grid-cols-2 gap-3 border-t border-border-default pt-5 sm:gap-4 lg:grid-cols-4"
          aria-hidden="true"
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="rounded-[10px] border border-border-default bg-subtle/40 p-4">
              <div className="br-skeleton h-3.5 w-24 rounded" />
              <div className="br-skeleton mt-3 h-8 w-11 rounded" />
              <div className="br-skeleton mt-2 h-3 w-4/5 rounded" />
            </div>
          ))}
        </div>

        {/* Animated skeleton preview: requirements ledger & project brief */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]" aria-hidden="true">
          <div className="rounded-[10px] border border-border-default bg-subtle/35 p-4">
            <div className="br-skeleton h-4 w-48 rounded" />
            <div className="br-skeleton mt-3 h-3.5 w-full rounded" />
            <div className="br-skeleton mt-2 h-3.5 w-5/6 rounded" />
            <div className="br-skeleton mt-3 h-10 w-full rounded-[8px]" />
          </div>
          <div className="rounded-[10px] border border-accent-border/50 bg-accent-subtle/45 p-4">
            <div className="br-skeleton h-4 w-36 rounded" />
            <div className="br-skeleton mt-3 h-3.5 w-full rounded" />
            <div className="br-skeleton mt-2 h-3.5 w-3/4 rounded" />
            <div className="br-skeleton mt-2 h-3.5 w-2/3 rounded" />
          </div>
        </div>
      </div>
    </div>
  )
}
