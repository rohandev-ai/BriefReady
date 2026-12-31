import { BriefReadyLogoMark } from './BriefReadyLogo.tsx'

export function Footer() {
  return (
    <footer className="br-surface-transition border-t border-border-default bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3 px-4 py-7 text-sm text-ink-muted sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2.5">
          <BriefReadyLogoMark className="h-6 w-6 shrink-0" />
          <span className="font-display text-base font-bold tracking-[-0.025em] text-ink">
            BriefReady<span className="text-pink" aria-hidden="true">.</span>
          </span>
          <span className="hidden h-3.5 w-px bg-border-default sm:inline-block" aria-hidden="true" />
          <span className="hidden text-sm sm:inline">Project Scoping</span>
        </div>
        <p className="leading-relaxed">
          Evidence-checked requirement analysis and editable project briefs.
        </p>
      </div>
    </footer>
  )
}
