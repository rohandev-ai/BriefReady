import { BriefReadyLogoMark } from './BriefReadyLogo.tsx'

export function Footer() {
  return (
    <footer className="no-print border-t border-border-default bg-canvas">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-start justify-between gap-2.5 px-4 py-6 text-sm text-ink-muted sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2">
          <BriefReadyLogoMark className="h-5 w-5 shrink-0" />
          <span className="font-display text-base font-medium text-ink">BriefReady</span>
        </div>
        <p>Client-request scoping with verbatim evidence and editable briefs.</p>
      </div>
    </footer>
  )
}
