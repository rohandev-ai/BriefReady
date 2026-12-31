interface BriefReadyLogoProps {
  showDescriptor?: boolean
  size?: 'sm' | 'md'
  inverted?: boolean
}

export function BriefReadyLogoMark({
  className = 'h-7 w-7',
  inverted = false,
}: {
  className?: string
  inverted?: boolean
}) {
  const tile = inverted ? 'var(--brief-cover-text)' : 'var(--brand-mark-bg)'
  const glyph = inverted ? 'var(--brief-cover-bg)' : 'var(--brand-mark-fg)'
  const rule = inverted ? 'var(--brief-cover-muted)' : 'var(--brand-mark-rule)'

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="6" fill={tile} />
      <path
        d="M6.5 7.25h5.8c2.6 0 4.2 1.25 4.2 3.3 0 1.45-.78 2.45-2 2.88 1.5.42 2.4 1.62 2.4 3.22 0 2.38-1.8 3.9-4.65 3.9H6.5V7.25Zm5.25 5.35c1.1 0 1.8-.52 1.8-1.42 0-.92-.7-1.4-1.8-1.4H9.45v2.82h2.3Zm.35 5.42c1.25 0 1.98-.6 1.98-1.58 0-1-.75-1.56-1.98-1.56H9.45v3.14h2.65Z"
        fill={glyph}
      />
      <path
        d="M17.95 7.25h5.35c2.95 0 4.7 1.55 4.7 4.02 0 1.9-.98 3.26-2.62 3.83l2.92 5.45h-3.35l-2.55-4.96h-1.5v4.96h-2.95V7.25Zm5.05 5.92c1.3 0 2.08-.68 2.08-1.78 0-1.1-.78-1.68-2.08-1.68h-2.1v3.46h2.1Z"
        fill={glyph}
      />
      <rect x="6.5" y="23.5" width="19" height="1.5" rx="0.75" fill={rule} />
    </svg>
  )
}

export function BriefReadyLogo({
  showDescriptor = false,
  size = 'md',
  inverted = false,
}: BriefReadyLogoProps) {
  const markSize = size === 'sm' ? 'h-6 w-6' : 'h-7 w-7'
  const wordmarkSize = size === 'sm' ? 'text-[1.0625rem]' : 'text-[1.1875rem]'
  const inkColor = inverted ? 'text-brief-cover-text' : 'text-ink'
  const mutedColor = inverted ? 'text-brief-cover-muted' : 'text-ink-muted'

  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <BriefReadyLogoMark className={`${markSize} shrink-0`} inverted={inverted} />
      <span className="flex min-w-0 items-baseline gap-2.5">
        <span
          className={`font-display ${wordmarkSize} leading-none font-medium tracking-[-0.02em] ${inkColor}`}
        >
          BriefReady
        </span>
        {showDescriptor && (
          <span className={`hidden truncate text-xs font-normal ${mutedColor} sm:inline`}>
            Project scoping
          </span>
        )}
      </span>
    </span>
  )
}
