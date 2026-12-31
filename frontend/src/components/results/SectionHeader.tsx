interface SectionHeaderProps {
  headingId: string
  title: string
  description?: string
  dotClass?: string
  count?: number
  countLabel?: string
}

export function SectionHeader({
  headingId,
  title,
  description,
  dotClass,
  count,
  countLabel,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          {dotClass && (
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
          )}
          <h2
            id={headingId}
            className="text-xl font-semibold tracking-[-0.02em] text-ink"
          >
            {title}
          </h2>
        </div>
        {description && (
          <p className="mt-1 max-w-[64ch] text-sm leading-relaxed text-ink-secondary [text-wrap:pretty]">
            {description}
          </p>
        )}
      </div>

      {typeof count === 'number' && (
        <span className="shrink-0 font-mono text-xs text-ink-muted tabular-nums">
          {count} {countLabel ?? (count === 1 ? 'item' : 'items')}
        </span>
      )}
    </div>
  )
}
