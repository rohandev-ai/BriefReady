import type { LucideIcon } from 'lucide-react'

interface SectionHeaderProps {
  headingId: string
  title: string
  description?: string
  icon: LucideIcon
  iconClassName?: string
  count?: number
  countLabel?: string
}

export function SectionHeader({
  headingId,
  title,
  description,
  icon: Icon,
  iconClassName = 'border-border-default bg-subtle text-ink-secondary',
  count,
  countLabel,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border ${iconClassName}`}
          aria-hidden="true"
        >
          <Icon className="h-4 w-4" strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <h2
            id={headingId}
            className="font-display text-xl font-bold tracking-[-0.02em] text-ink sm:text-[1.375rem]"
          >
            {title}
          </h2>
          {description && (
            <p className="mt-1 max-w-[66ch] text-base leading-relaxed text-ink-secondary [text-wrap:pretty]">
              {description}
            </p>
          )}
        </div>
      </div>

      {typeof count === 'number' && (
        <span className="inline-flex min-h-7 shrink-0 items-center rounded-[8px] border border-border-default bg-surface px-2.5 py-0.5 text-sm font-medium text-ink-secondary tabular-nums">
          {count} {countLabel ?? (count === 1 ? 'item' : 'items')}
        </span>
      )}
    </div>
  )
}
