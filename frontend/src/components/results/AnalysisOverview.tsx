import { ArrowDownRight } from 'lucide-react'

interface AnalysisOverviewProps {
  confirmedCount: number
  unclearCount: number
  missingCount: number
  assumptionsCount: number
  questionsCount: number
  checklistCompletedCount: number
  checklistTotalCount: number
}

interface SummaryMetric {
  label: string
  count: number
  href: string
  description: string
  dotClass: string
}

export function AnalysisOverview({
  confirmedCount,
  unclearCount,
  missingCount,
  assumptionsCount,
  questionsCount,
  checklistCompletedCount,
  checklistTotalCount,
}: AnalysisOverviewProps) {
  const metrics: readonly SummaryMetric[] = [
    {
      label: 'Confirmed',
      count: confirmedCount,
      href: '#confirmed-requirements',
      description: 'Stated with exact quotes',
      dotClass: 'bg-confirmed-accent',
    },
    {
      label: 'Unclear',
      count: unclearCount,
      href: '#unclear-requirements',
      description: 'Needs clarification',
      dotClass: 'bg-unclear-accent',
    },
    {
      label: 'Missing',
      count: missingCount,
      href: '#missing-information',
      description: 'Not mentioned yet',
      dotClass: 'bg-missing-accent',
    },
    {
      label: 'Assumptions',
      count: assumptionsCount,
      href: '#unsupported-assumptions',
      description: 'Do-not-assume warnings',
      dotClass: 'bg-assumption-accent',
    },
  ]

  return (
    <section
      id="analysis-overview"
      aria-labelledby="analysis-overview-heading"
      className="br-enter scroll-mt-20 overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-card)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default bg-sidebar px-5 py-3">
        <h2 id="analysis-overview-heading" className="text-sm font-medium text-ink-secondary">
          Summary
        </h2>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href="#project-brief"
            className="inline-flex items-center gap-1 text-sm font-medium text-ink underline decoration-border-strong underline-offset-4 transition-colors hover:decoration-ink"
          >
            <span>Jump to Project Brief</span>
            <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a
            href="#project-checklist"
            className="inline-flex items-center gap-1 text-sm font-medium text-confirmed underline decoration-confirmed-border underline-offset-4 transition-colors hover:decoration-confirmed"
          >
            <span>Checklist ({checklistCompletedCount}/{checklistTotalCount})</span>
            <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      <ul
        role="list"
        className="grid grid-cols-2 divide-x divide-y divide-border-default sm:grid-cols-4 sm:divide-y-0"
      >
        {metrics.map(({ label, count, href, description, dotClass }) => (
          <li key={label}>
            <a
              href={href}
              className="flex h-full flex-col px-5 py-4 transition-colors hover:bg-subtle/60"
            >
              <span className="flex items-center gap-2 text-sm text-ink-secondary">
                <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
                <span>{label}</span>
              </span>
              <p className="mt-2 font-display text-4xl leading-none font-medium tracking-[-0.03em] text-ink tabular-nums">
                {count}
              </p>
              <p className="mt-2 text-sm text-ink-muted">{description}</p>
            </a>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border-default bg-sidebar/70 px-5 py-2.5 text-sm text-ink-secondary">
        <a href="#clarification-questions" className="transition-colors hover:text-ink">
          Clarification questions{' '}
          <span className="ml-1 font-mono text-xs text-ink-muted tabular-nums">
            ({questionsCount})
          </span>
        </a>
        <a href="#project-checklist" className="transition-colors hover:text-ink">
          Complete checklist{' '}
          <span className="ml-1 font-mono text-xs text-confirmed tabular-nums">
            ({checklistCompletedCount}/{checklistTotalCount})
          </span>
        </a>
      </div>
    </section>
  )
}
