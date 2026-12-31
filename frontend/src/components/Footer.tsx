import { BriefReadyLogoMark } from './BriefReadyLogo.tsx'

export function Footer() {
  return (
    <footer className="no-print w-full border-t border-border-default bg-sidebar">
      <div className="flex w-full flex-col items-start justify-between gap-2.5 px-4 py-5 text-sm text-ink-muted sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2">
          <BriefReadyLogoMark className="h-5 w-5 shrink-0" />
          <span className="font-display text-base font-medium text-ink">BriefReady</span>
        </div>
        <p>Client-request scoping with verbatim evidence, editable briefs, and completion tracking.</p>
      </div>
    </footer>
  )
}
