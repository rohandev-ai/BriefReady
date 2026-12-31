interface BriefReadyLogoProps {
  showDescriptor?: boolean
  size?: 'sm' | 'md'
}

export function BriefReadyLogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="var(--brand-mark-bg)" />
      <path
        d="M6.5 7.25h5.8c2.6 0 4.2 1.25 4.2 3.3 0 1.45-.78 2.45-2 2.88 1.5.42 2.4 1.62 2.4 3.22 0 2.38-1.8 3.9-4.65 3.9H6.5V7.25Zm5.25 5.35c1.1 0 1.8-.52 1.8-1.42 0-.92-.7-1.4-1.8-1.4H9.45v2.82h2.3Zm.35 5.42c1.25 0 1.98-.6 1.98-1.58 0-1-.75-1.56-1.98-1.56H9.45v3.14h2.65Z"
        fill="var(--brand-mark-fg)"
      />
      <path
        d="M17.95 7.25h5.35c2.95 0 4.7 1.55 4.7 4.02 0 1.9-.98 3.26-2.62 3.83l2.92 5.45h-3.35l-2.55-4.96h-1.5v4.96h-2.95V7.25Zm5.05 5.92c1.3 0 2.08-.68 2.08-1.78 0-1.1-.78-1.68-2.08-1.68h-2.1v3.46h2.1Z"
        fill="var(--brand-mark-fg)"
      />
      <rect x="6.5" y="23.25" width="19" height="2.25" rx="1" fill="var(--brand-mark-accent)" />
    </svg>
  )
}

export function BriefReadyLogo({ showDescriptor = true, size = 'md' }: BriefReadyLogoProps) {
  const markSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8'
  const wordmarkSize = size === 'sm' ? 'text-[1.0625rem]' : 'text-[1.1875rem]'

  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <BriefReadyLogoMark className={`${markSize} shrink-0`} />
      <span className="flex min-w-0 items-center gap-2.5">
        <span
          className={`font-display ${wordmarkSize} leading-none font-bold tracking-[-0.025em] text-ink`}
        >
          BriefReady<span className="text-pink" aria-hidden="true">.</span>
        </span>
        {showDescriptor && (
          <>
            <span
              className="hidden h-4 w-px bg-border-default sm:inline-block"
              aria-hidden="true"
            />
            <span className="hidden truncate text-sm font-medium text-ink-muted sm:inline">
              Project Scoping
            </span>
          </>
        )}
      </span>
    </span>
  )
}
