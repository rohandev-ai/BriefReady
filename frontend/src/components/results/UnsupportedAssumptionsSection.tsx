import { ShieldAlert } from 'lucide-react'
import type { AssumptionItem } from '../../types/analysis.ts'
import { SectionHeader } from './SectionHeader.tsx'
import { PriorityBadge } from './StatusBadge.tsx'

interface UnsupportedAssumptionsSectionProps {
  items: AssumptionItem[]
}

export function UnsupportedAssumptionsSection({ items }: UnsupportedAssumptionsSectionProps) {
  const headingId = 'unsupported-assumptions-heading'

  return (
    <section
      id="unsupported-assumptions"
      aria-labelledby={headingId}
      className="br-surface-transition scroll-mt-24 rounded-xl border border-dashed border-assumption-border bg-assumption-bg p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <SectionHeader
          headingId={headingId}
          title="Unsupported assumptions"
          description="Warnings kept separate from requirements — do not treat these unverified inferences as confirmed client intent, promised features, or agreed timelines or budgets."
          icon={ShieldAlert}
          iconClassName="border-assumption-border bg-surface text-assumption"
          count={items.length}
          countLabel={items.length === 1 ? 'warning' : 'warnings'}
        />
      </div>

      {items.length === 0 ? (
        <p className="mt-5 rounded-xl border border-dashed border-assumption-border bg-surface/75 px-5 py-6 text-base text-ink-muted">
          No unsupported assumptions identified.
        </p>
      ) : (
        <ul role="list" className="mt-5 flex flex-col gap-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="br-surface-transition rounded-xl border border-dashed border-assumption-border bg-surface p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-assumption-border bg-assumption-bg px-2.5 py-0.5 text-sm font-semibold text-assumption">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Do not assume</span>
                  </span>
                  <p className="mt-2.5 max-w-[66ch] text-base font-semibold leading-snug text-ink">
                    {item.statement}
                  </p>
                </div>

                <PriorityBadge level={item.risk} prefix="Risk" />
              </div>

              {(item.basis || item.impact) && (
                <dl className="mt-4 grid grid-cols-1 gap-3.5 border-t border-border-default pt-3.5 text-sm leading-relaxed sm:grid-cols-2 sm:gap-5">
                  {item.basis && (
                    <div>
                      <dt className="font-semibold text-ink">Basis</dt>
                      <dd className="mt-0.5 text-ink-secondary">{item.basis}</dd>
                    </div>
                  )}
                  {item.impact && (
                    <div>
                      <dt className="font-semibold text-ink">Potential impact</dt>
                      <dd className="mt-0.5 text-ink-secondary">{item.impact}</dd>
                    </div>
                  )}
                </dl>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
