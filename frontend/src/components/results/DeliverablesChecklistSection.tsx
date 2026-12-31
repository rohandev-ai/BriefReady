import { ClipboardList } from 'lucide-react'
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
    <section id="deliverables-checklist" aria-labelledby={headingId} className="scroll-mt-24">
      <div className="mb-4">
        <SectionHeader
          headingId={headingId}
          title="Deliverables checklist"
          description="Track project delivery locally without modifying the original analysis response."
          icon={ClipboardList}
          iconClassName="border-accent-border bg-accent-subtle text-accent"
          count={totalCount}
          countLabel={totalCount === 1 ? 'deliverable' : 'deliverables'}
        />
      </div>

      {totalCount === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong bg-surface/70 px-5 py-6 text-base text-ink-muted">
          No deliverables listed yet.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-card)]">
          {/* Tracker header + animated progress bar */}
          <div className="border-b border-border-default bg-subtle px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-ink">Project delivery progress</span>
              <span className="font-semibold text-accent-interactive tabular-nums">
                {completedCount} of {totalCount} completed ({percent}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Deliverables completion progress"
              aria-valuemin={0}
              aria-valuemax={totalCount}
              aria-valuenow={completedCount}
              aria-valuetext={`${completedCount} of ${totalCount} deliverables completed`}
              className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-border-default"
            >
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          <div
            aria-hidden="true"
            className="hidden grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-4 border-b border-border-default bg-canvas/70 px-5 py-2 text-sm font-medium text-ink-muted sm:grid"
          >
            <span>Done</span>
            <span>Deliverable</span>
            <span>Phase &amp; state</span>
          </div>

          <ul role="list" className="divide-y divide-border-default">
            {items.map((item) => {
              const isCompleted = completedIds.has(item.id)
              const checkboxId = `deliverable-check-${item.id}`
              const dependencyLabels = resolveDependencyLabels(item.depends_on, lookup)

              return (
                <li
                  key={item.id}
                  className={`grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3 p-4 transition-colors duration-150 sm:grid-cols-[2.25rem_minmax(0,1fr)_auto] sm:items-start sm:gap-4 sm:p-5 ${
                    isCompleted ? 'bg-subtle/45' : 'bg-surface hover:bg-subtle/25'
                  }`}
                >
                  <div className="flex items-start justify-start pt-0.5 sm:justify-center">
                    <input
                      id={checkboxId}
                      type="checkbox"
                      checked={isCompleted}
                      onChange={() => onToggleComplete(item.id)}
                      className="br-checkbox h-4.5 w-4.5 shrink-0 cursor-pointer rounded border-border-strong accent-accent"
                    />
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor={checkboxId}
                      className={`cursor-pointer font-display text-base font-semibold tracking-[-0.01em] transition-colors ${
                        isCompleted ? 'text-ink-muted line-through' : 'text-ink'
                      }`}
                    >
                      {item.title}
                    </label>

                    {item.description && (
                      <p className="mt-1 max-w-[68ch] text-base leading-relaxed text-ink-secondary">
                        {item.description}
                      </p>
                    )}

                    {dependencyLabels.length > 0 && (
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        <span className="font-semibold text-ink-secondary">Depends on: </span>
                        {dependencyLabels.join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="col-start-2 flex flex-wrap items-center gap-1.5 sm:col-start-auto sm:flex-col sm:items-end">
                    <span
                      className={`inline-flex items-center rounded-[8px] border px-2.5 py-0.5 text-sm font-medium ${
                        isCompleted
                          ? 'br-pop border-confirmed-border bg-confirmed-bg text-confirmed'
                          : 'border-border-default bg-subtle text-ink-muted'
                      }`}
                    >
                      {isCompleted ? 'Completed' : 'Pending'}
                    </span>
                    {item.phase && <CategoryTag label={item.phase} />}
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
