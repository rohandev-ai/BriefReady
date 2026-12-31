import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  CheckCircle2,
  ClipboardList,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react'

interface AnalysisOverviewProps {
  confirmedCount: number
  unclearCount: number
  missingCount: number
  assumptionsCount: number
  questionsCount: number
  deliverablesCount: number
}

interface SummaryMetric {
  label: string
  count: number
  href: string
  description: string
  icon: typeof CheckCircle2
  topBar: string
  iconClass: string
  dotClass: string
  delayClass: string
}

export function AnalysisOverview({
  confirmedCount,
  unclearCount,
  missingCount,
  assumptionsCount,
  questionsCount,
  deliverablesCount,
}: AnalysisOverviewProps) {
  const metrics: readonly SummaryMetric[] = [
    {
      label: 'Confirmed requirements',
      count: confirmedCount,
      href: '#confirmed-requirements',
      description: 'Explicitly stated with exact evidence',
      icon: CheckCircle2,
      topBar: 'bg-confirmed-accent',
      iconClass: 'border-confirmed-border bg-confirmed-bg text-confirmed',
      dotClass: 'bg-confirmed-accent',
      delayClass: 'br-enter br-delay-1',
    },
    {
      label: 'Unclear requirements',
      count: unclearCount,
      href: '#unclear-requirements',
      description: 'Mentioned, details need clarification',
      icon: AlertTriangle,
      topBar: 'bg-unclear-accent',
      iconClass: 'border-unclear-border bg-unclear-bg text-unclear',
      dotClass: 'bg-unclear-accent',
      delayClass: 'br-enter br-delay-2',
    },
    {
      label: 'Missing requirements',
      count: missingCount,
      href: '#missing-information',
      description: 'Not mentioned in the request',
      icon: AlertCircle,
      topBar: 'bg-missing-accent',
      iconClass: 'border-missing-border bg-missing-bg text-missing',
      dotClass: 'bg-missing-accent',
      delayClass: 'br-enter br-delay-3',
    },
    {
      label: 'Unsupported assumptions',
      count: assumptionsCount,
      href: '#unsupported-assumptions',
      description: 'Warnings to confirm before kickoff',
      icon: ShieldAlert,
      topBar: 'bg-assumption-accent',
      iconClass: 'border-assumption-border bg-assumption-bg text-assumption',
      dotClass: 'bg-assumption-accent',
      delayClass: 'br-enter br-delay-3',
    },
  ]

  return (
    <section
      id="analysis-overview"
      aria-labelledby="analysis-overview-heading"
      className="scroll-mt-24 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="analysis-overview-heading"
            className="font-display text-xl font-bold tracking-[-0.02em] text-ink sm:text-[1.375rem]"
          >
            Summary metrics
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Counts are derived directly from the analyzed request — select any metric to jump to
            its section.
          </p>
        </div>

        <a
          href="#project-brief"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-[10px] border border-accent-border bg-accent-subtle px-3.5 py-1.5 text-sm font-semibold text-accent-interactive transition-[background-color,border-color,transform] duration-150 hover:-translate-y-[1px] hover:border-accent hover:text-accent active:translate-y-0"
        >
          <span>Jump to Project Brief</span>
          <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      <ul role="list" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(
          ({ label, count, href, description, icon: Icon, topBar, iconClass, dotClass, delayClass }) => (
            <li key={label} className={delayClass}>
              <a
                href={href}
                className="br-surface-transition group relative flex h-full flex-col overflow-hidden rounded-xl border border-border-default bg-surface p-5 shadow-[var(--shadow-card)] hover:-translate-y-[2px] hover:border-border-strong hover:shadow-[var(--shadow-hover)]"
              >
                <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-[3px] ${topBar}`} />
                <div className="flex items-start justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-medium text-ink-secondary">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border ${iconClass}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" strokeWidth={2} />
                  </span>
                </div>
                <p className="mt-3 font-display text-[2.5rem] leading-none font-bold tracking-[-0.035em] text-ink tabular-nums">
                  {count}
                </p>
                <p className="mt-2.5 text-sm leading-snug text-ink-muted">{description}</p>
              </a>
            </li>
          ),
        )}
      </ul>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-border-default bg-subtle px-5 py-3">
        <a
          href="#clarification-questions"
          className="inline-flex min-h-8 items-center gap-2 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
        >
          <HelpCircle className="h-4 w-4 text-accent-interactive" aria-hidden="true" />
          <span>Clarification questions</span>
          <span className="rounded-[8px] border border-border-default bg-surface px-2 py-0.5 text-sm font-semibold text-ink tabular-nums">
            {questionsCount}
          </span>
        </a>
        <a
          href="#deliverables-checklist"
          className="inline-flex min-h-8 items-center gap-2 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
        >
          <ClipboardList className="h-4 w-4 text-accent-interactive" aria-hidden="true" />
          <span>Deliverables</span>
          <span className="rounded-[8px] border border-border-default bg-surface px-2 py-0.5 text-sm font-semibold text-ink tabular-nums">
            {deliverablesCount}
          </span>
        </a>
      </div>
    </section>
  )
}
