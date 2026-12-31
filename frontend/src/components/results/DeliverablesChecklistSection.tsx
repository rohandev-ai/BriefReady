import { useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import type { AnalysisResponse } from '../../types/analysis.ts'
import {
  buildProjectChecklistItems,
  formatChecklistText,
  type ChecklistCategory,
} from '../../utils/projectChecklist.ts'
import { CopyButton } from './CopyButton.tsx'
import { SectionHeader } from './SectionHeader.tsx'
import { CategoryTag } from './StatusBadge.tsx'

type ChecklistFilter = 'all' | 'deliverables' | 'confirmed' | 'questions' | 'open'

interface DeliverablesChecklistSectionProps {
  /** Full working analysis used to assemble the final complete project checklist. */
  analysis: AnalysisResponse
  /** Local UI completion state kept strictly separate from the canonical API payload. */
  completedIds: ReadonlySet<string>
  onToggleComplete: (key: string) => void
}

const FILTER_TABS: readonly {
  id: ChecklistFilter
  label: string
  matches: (cat: ChecklistCategory) => boolean
}[] = [
  { id: 'all', label: 'All items', matches: () => true },
  { id: 'deliverables', label: 'Deliverables', matches: (c) => c === 'deliverables' },
  { id: 'confirmed', label: 'Confirmed', matches: (c) => c === 'confirmed' },
  { id: 'questions', label: 'Questions', matches: (c) => c === 'questions' },
  {
    id: 'open',
    label: 'Gaps & warnings',
    matches: (c) => c === 'gaps' || c === 'assumptions',
  },
]

const CATEGORY_DOT: Record<ChecklistCategory, string> = {
  deliverables: 'bg-ink-secondary',
  confirmed: 'bg-confirmed-accent',
  questions: 'bg-ink-muted',
  gaps: 'bg-unclear-accent',
  assumptions: 'bg-assumption-accent',
}

export function DeliverablesChecklistSection({
  analysis,
  completedIds,
  onToggleComplete,
}: DeliverablesChecklistSectionProps) {
  const headingId = 'project-checklist-heading'
  const [activeFilter, setActiveFilter] = useState<ChecklistFilter>('all')

  const allItems = useMemo(() => buildProjectChecklistItems(analysis), [analysis])

  const totalCount = allItems.length
  const completedCount = allItems.reduce(
    (count, item) => (completedIds.has(item.key) ? count + 1 : count),
    0,
  )
  const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100)

  const currentTab = FILTER_TABS.find((tab) => tab.id === activeFilter) ?? FILTER_TABS[0]
  const visibleItems = allItems.filter((item) => currentTab.matches(item.category))

  return (
    <section id="project-checklist" aria-labelledby={headingId} className="scroll-mt-20">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          <SectionHeader
            headingId={headingId}
            title="Complete project checklist"
            description="All deliverables, confirmed scope, questions, gaps, and assumption checks in one place. Completed items turn green with a check mark."
            dotClass="bg-confirmed-accent"
            count={totalCount}
            countLabel={totalCount === 1 ? 'item' : 'items'}
          />
        </div>
        {totalCount > 0 && (
          <div className="no-print shrink-0">
            <CopyButton
              getText={() => formatChecklistText(allItems, completedIds)}
              ariaLabel="Copy complete project checklist"
              label="Copy checklist"
              variant="secondary"
            />
          </div>
        )}
      </div>

      {totalCount === 0 ? (
        <p className="rounded-xl border border-dashed border-border-strong bg-surface/60 px-5 py-6 text-base text-ink-muted">
          No checklist items available yet.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-card)]">
          {/* Progress header + category filter tabs */}
          <div className="border-b border-border-default bg-sidebar px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium text-ink">Overall completion</span>
              <span className="font-mono text-xs font-medium text-confirmed tabular-nums">
                {completedCount} / {totalCount} completed ({percent}%)
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Complete project checklist progress"
              aria-valuemin={0}
              aria-valuemax={totalCount}
              aria-valuenow={completedCount}
              aria-valuetext={`${completedCount} of ${totalCount} items completed`}
              className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-border-default"
            >
              <div
                className="h-full rounded-full bg-confirmed-accent transition-[width] duration-300 ease-out"
                style={{ width: `${percent}%` }}
              />
            </div>

            <div
              role="tablist"
              aria-label="Filter checklist items"
              className="no-print mt-4 flex flex-wrap items-center gap-1.5"
            >
              {FILTER_TABS.map((tab) => {
                const countForTab = allItems.filter((item) => tab.matches(item.category)).length
                if (tab.id !== 'all' && countForTab === 0) return null
                const isSelected = activeFilter === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors ${
                      isSelected
                        ? 'border-ink bg-accent font-medium text-accent-fg'
                        : 'border-border-default bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isSelected ? 'opacity-80' : 'text-ink-muted'
                      }`}
                    >
                      {countForTab}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Checklist rows: turning green with crisp check icon (no cross-out line) */}
          <ul role="list" className="grid grid-cols-1 gap-3 p-4 sm:p-5 xl:grid-cols-2">
            {visibleItems.map((item) => {
              const isCompleted = completedIds.has(item.key)
              const checkboxId = `checklist-item-${item.key}`

              return (
                <li key={item.key} className="h-full">
                  <label
                    htmlFor={checkboxId}
                    className={`flex h-full cursor-pointer items-start gap-3.5 rounded-xl border p-4 transition-all duration-150 ${
                      isCompleted
                        ? 'border-confirmed-border bg-confirmed-bg'
                        : 'border-border-default bg-surface hover:border-border-strong hover:bg-subtle/40'
                    }`}
                  >
                    <input
                      id={checkboxId}
                      type="checkbox"
                      checked={isCompleted}
                      onChange={() => onToggleComplete(item.key)}
                      className="peer sr-only"
                    />

                    {/* Custom accessible check box: fills emerald green with crisp white check */}
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus-ring)] ${
                        isCompleted
                          ? 'border-confirmed-accent bg-confirmed-accent text-white'
                          : 'border-border-strong bg-canvas text-transparent'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2.75} />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <span
                          className={`text-base font-medium leading-snug transition-colors ${
                            isCompleted ? 'text-confirmed' : 'text-ink'
                          }`}
                        >
                          {item.title}
                        </span>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-confirmed-border bg-surface px-2.5 py-0.5 text-xs font-medium text-confirmed">
                              <Check className="h-3 w-3" strokeWidth={2.75} aria-hidden="true" />
                              <span>Done</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-subtle px-2.5 py-0.5 text-xs text-ink-secondary">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOT[item.category]}`}
                                aria-hidden="true"
                              />
                              <span>{item.categoryLabel}</span>
                            </span>
                          )}
                          {item.meta && <CategoryTag label={item.meta} />}
                        </div>
                      </div>

                      {item.detail && (
                        <p
                          className={`mt-1.5 text-sm leading-relaxed ${
                            isCompleted ? 'text-confirmed/85' : 'text-ink-secondary'
                          }`}
                        >
                          {item.detail}
                        </p>
                      )}

                      {item.dependencies && item.dependencies.length > 0 && (
                        <p className="mt-2 text-xs text-ink-muted">
                          <span className="font-medium text-ink-secondary">Depends on: </span>
                          {item.dependencies.join(', ')}
                        </p>
                      )}
                    </div>
                  </label>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
