import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react'
import type { PriorityLevel, RequirementStatus } from '../../types/analysis.ts'

interface StatusConfig {
  label: string
  icon: LucideIcon
  className: string
}

const REQUIREMENT_STATUS_MAP: Record<RequirementStatus, StatusConfig> = {
  confirmed: {
    label: 'Confirmed',
    icon: CheckCircle2,
    className: 'border-confirmed-border bg-confirmed-bg text-confirmed',
  },
  unclear: {
    label: 'Unclear',
    icon: AlertTriangle,
    className: 'border-unclear-border bg-unclear-bg text-unclear',
  },
  missing: {
    label: 'Missing',
    icon: AlertCircle,
    className: 'border-missing-border bg-missing-bg text-missing',
  },
}

const PRIORITY_STYLE_MAP: Record<PriorityLevel, { label: string; className: string }> = {
  high: {
    label: 'High',
    className: 'border-missing-border bg-missing-bg text-missing',
  },
  medium: {
    label: 'Medium',
    className: 'border-unclear-border bg-unclear-bg text-unclear',
  },
  low: {
    label: 'Low',
    className: 'border-border-default bg-subtle text-ink-secondary',
  },
}

export function RequirementStatusBadge({ status }: { status: RequirementStatus }) {
  const { label, icon: Icon, className } = REQUIREMENT_STATUS_MAP[status]
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border px-2.5 py-0.5 text-sm font-medium ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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
  const { label, className } = PRIORITY_STYLE_MAP[level]
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-[8px] border px-2.5 py-0.5 text-sm font-medium ${className}`}
    >
      <span className="sr-only">{prefix}: </span>
      <span>
        {label} {prefix.toLowerCase()}
      </span>
    </span>
  )
}

export function AssumptionBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border border-dashed border-assumption-border bg-assumption-bg px-2.5 py-0.5 text-sm font-medium text-assumption">
      <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Warning: Unsupported assumption</span>
    </span>
  )
}

export function CategoryTag({ label }: { label: string }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-[8px] border border-border-default bg-subtle px-2.5 py-0.5 text-sm font-medium capitalize text-ink-muted">
      {label}
    </span>
  )
}
