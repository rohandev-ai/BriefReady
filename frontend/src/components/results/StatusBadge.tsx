import type { PriorityLevel, RequirementStatus } from '../../types/analysis.ts'

const REQUIREMENT_STATUS_MAP: Record<RequirementStatus, { label: string; dotClass: string }> = {
  confirmed: {
    label: 'Confirmed',
    dotClass: 'bg-confirmed-accent',
  },
  unclear: {
    label: 'Unclear',
    dotClass: 'bg-unclear-accent',
  },
  missing: {
    label: 'Missing',
    dotClass: 'bg-missing-accent',
  },
}

const PRIORITY_STYLE_MAP: Record<PriorityLevel, { label: string; dotClass: string }> = {
  high: {
    label: 'High',
    dotClass: 'bg-missing-accent',
  },
  medium: {
    label: 'Medium',
    dotClass: 'bg-unclear-accent',
  },
  low: {
    label: 'Low',
    dotClass: 'bg-border-strong',
  },
}

export function RequirementStatusBadge({ status }: { status: RequirementStatus }) {
  const { label, dotClass } = REQUIREMENT_STATUS_MAP[status]
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border-default bg-surface px-2.5 py-0.5 text-sm font-medium text-ink">
      <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
      <span>{label}</span>
    </span>
  )
}

export function PriorityBadge({
  level,
  prefix = 'Priority',
}: {
  level: PriorityLevel
  prefix?: string
}) {
  const { label, dotClass } = PRIORITY_STYLE_MAP[level]
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border-default bg-subtle px-2.5 py-0.5 text-sm font-medium text-ink-secondary">
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
      <span className="sr-only">{prefix}: </span>
      <span>
        {label} {prefix.toLowerCase()}
      </span>
    </span>
  )
}

export function AssumptionBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-dashed border-border-strong bg-surface px-2.5 py-0.5 text-sm font-medium text-ink">
      <span>Do not assume</span>
    </span>
  )
}

export function CategoryTag({ label }: { label: string }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-md border border-border-default bg-subtle px-2 py-0.5 text-sm capitalize text-ink-muted">
      {label}
    </span>
  )
}
