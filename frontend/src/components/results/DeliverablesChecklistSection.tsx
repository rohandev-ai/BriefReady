import type {
  AssumptionItem,
  ClarificationQuestion,
  DeliverableItem,
  RequirementItem,
} from '../../types/analysis.ts'
import { resolveDependencyLabels } from '../../utils/resolveDependencies.ts'
import { SectionHeader } from './SectionHeader.tsx'
import { CategoryTag } from './StatusBadge.tsx'

interface DeliverablesChecklistSectionProps {
  items: DeliverableItem[]
  /** Optional read-only references used solely to resolve IDs in `depends_on` labels. */
  requirements?: readonly RequirementItem[]
  clarificationQuestions?: readonly ClarificationQuestion[]
  unsupportedAssumptions?: readonly AssumptionItem[]
  /** Local UI completion state kept strictly separate from the canonical API payload. */
  completedIds: ReadonlySet<string>
  onToggleComplete: (id: string) => void
}

export function DeliverablesChecklistSection({
  items,
  requirements,
  clarificationQuestions,
  unsupportedAssumptions,
  completedIds,
  onToggleComplete,
}: DeliverablesChecklistSectionProps) {
  const headingId = 'deliverables-checklist-heading'
  const totalCount = items.length
  const lookup = {
    deliverables: items,
    requirements,
    clarificationQuestions,
    unsupportedAssumptions,
  }
  const completedCount = items.reduce(
    (count, item) => (completedIds.has(item.id) ? count + 1 : count),
    0,
  )
  const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100)

  return (
    <section id="deliverables-checklist" aria-labelledby={headingId} className="scroll-mt-20">
      <div className="mb-4">
        <SectionHeader
          headingId={headingId}
          title="Deliverables checklist"
          description="Track completion locally without altering the original analysis."
          count={totalCount}
          countLabel={totalCount === 1 ? 'deliverable' : 'deliverables'}
        />
      </div>

      {totalCount === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong bg-surface/60 px-5 py-6 text-base text-ink-muted">
          No deliverables listed yet.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-card)]">
          <div className="border-b border-border-default bg-subtle/55 px-5 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium text-ink-secondary">Progress</span>
              <span className="font-mono text-xs text-ink tabular-nums">
                {completedCount} / {totalCount} ({percent}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Deliverables completion progress"
              aria-valuemin={0}
              aria-valuemax={totalCount}
              aria-valuenow={completedCount}
              aria-valuetext={`${completedCount} of ${totalCount} deliverables completed`}
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border-default"
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          <ul role="list" className="divide-y divide-border-default">
            {items.map((item) => {
              const isCompleted = completedIds.has(item.id)
              const checkboxId = `deliverable-check-${item.id}`
              const dependencyLabels = resolveDependencyLabels(item.depends_on, lookup)

              return (
                <li
                  key={item.id}
                  className={`flex items-start gap-3.5 p-5 transition-colors ${
                    isCompleted ? 'bg-subtle/40' : 'bg-surface hover:bg-subtle/25'
                  }`}
                >
                  <input
                    id={checkboxId}
                    type="checkbox"
                    checked={isCompleted}
                    onChange={() => onToggleComplete(item.id)}
                    className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-border-strong accent-accent"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <label
                        htmlFor={checkboxId}
                        className={`cursor-pointer text-base font-medium tracking-[-0.01em] transition-colors ${
                          isCompleted ? 'text-ink-muted line-through' : 'text-ink'
                        }`}
                      >
                        {item.title}
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isCompleted && (
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-border-default bg-surface px-2 py-0.5 text-sm text-ink-secondary">
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-confirmed-accent"
                              aria-hidden="true"
                            />
                            Done
                          </span>
                        )}
                        {item.phase && <CategoryTag label={item.phase} />}
                      </div>
                    </div>

                    {item.description && (
                      <p className="mt-1 max-w-[68ch] text-base leading-relaxed text-ink-secondary">
                        {item.description}
                      </p>
                    )}

                    {dependencyLabels.length > 0 && (
                      <p className="mt-2 text-sm text-ink-muted">
                        <span className="font-medium text-ink-secondary">Depends on: </span>
                        {dependencyLabels.join(', ')}
                      </p>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
