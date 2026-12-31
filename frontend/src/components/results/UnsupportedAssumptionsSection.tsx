import type { AssumptionItem } from '../../types/analysis.ts'
import { SectionHeader } from './SectionHeader.tsx'
import { AssumptionBadge, PriorityBadge } from './StatusBadge.tsx'

interface UnsupportedAssumptionsSectionProps {
  items: AssumptionItem[]
}

export function UnsupportedAssumptionsSection({ items }: UnsupportedAssumptionsSectionProps) {
  const headingId = 'unsupported-assumptions-heading'

  return (
    <section
      id="unsupported-assumptions"
      aria-labelledby={headingId}
      className="scroll-mt-20 rounded-xl border border-dashed border-border-strong bg-subtle/75 p-5 sm:p-6"
    >
      <SectionHeader
        headingId={headingId}
        title="Unsupported assumptions"
        description="Warnings kept separate from requirements — do not treat these unverified inferences as client intent, promised features, or agreed timelines or budgets."
        dotClass="bg-assumption-accent"
        count={items.length}
        countLabel={items.length === 1 ? 'warning' : 'warnings'}
      />

      {items.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-border-strong bg-surface/70 px-5 py-5 text-base text-ink-muted">
          No unsupported assumptions identified.
        </p>
      ) : (
        <ul role="list" className="mt-5 grid grid-cols-1 gap-3.5 xl:grid-cols-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex h-full flex-col justify-between rounded-xl border border-dashed border-border-strong bg-surface p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <AssumptionBadge />
                  <p className="mt-2.5 max-w-[66ch] text-base font-medium leading-snug text-ink">
                    {item.statement}
                  </p>
                </div>

                <PriorityBadge level={item.risk} prefix="Risk" />
              </div>

              {(item.basis || item.impact) && (
                <dl className="mt-4 grid grid-cols-1 gap-3.5 border-t border-border-default pt-3.5 text-sm leading-relaxed sm:grid-cols-2 sm:gap-5">
                  {item.basis && (
                    <div>
                      <dt className="font-medium text-ink">Basis</dt>
                      <dd className="mt-0.5 text-ink-secondary">{item.basis}</dd>
                    </div>
                  )}
                  {item.impact && (
                    <div>
                      <dt className="font-medium text-ink">Potential impact</dt>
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
