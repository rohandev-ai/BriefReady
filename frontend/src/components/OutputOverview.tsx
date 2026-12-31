import { CheckSquare, FileCheck2, HelpCircle, type LucideIcon } from 'lucide-react'

interface OutputItem {
  step: string
  title: string
  description: string
  icon: LucideIcon
}

const OUTPUT_ITEMS: readonly OutputItem[] = [
  {
    step: '01',
    title: 'Evidence-checked triage',
    description:
      'Separates confirmed requirements from unclear topics, missing details, and unsupported assumptions using exact client quotes.',
    icon: CheckSquare,
  },
  {
    step: '02',
    title: 'Client-ready questions',
    description:
      'Prioritizes follow-up questions in plain language so stakeholders resolve scope blockers before kickoff.',
    icon: HelpCircle,
  },
  {
    step: '03',
    title: 'Editable project brief',
    description:
      'Produces a structured, client-facing brief paired with a deliverables checklist ready to edit and copy.',
    icon: FileCheck2,
  },
]

export function OutputOverview() {
  return (
    <section
      id="outputs"
      aria-labelledby="outputs-heading"
      className="br-surface-transition w-full scroll-mt-24 border-t border-border-default bg-subtle"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2
              id="outputs-heading"
              className="font-display text-2xl font-bold tracking-[-0.025em] text-ink"
            >
              What the analysis produces
            </h2>
            <p className="mt-1.5 max-w-[46ch] text-base leading-relaxed text-ink-secondary">
              Three transparent scoping artifacts grounded in what the client actually wrote.
            </p>
          </div>
        </div>

        <ol role="list" className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {OUTPUT_ITEMS.map(({ step, title, description, icon: Icon }) => (
            <li
              key={title}
              className="br-surface-transition flex flex-col rounded-xl border border-border-default bg-surface p-5 shadow-[var(--shadow-card)] hover:-translate-y-[2px] hover:border-border-strong hover:shadow-[var(--shadow-hover)]"
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-accent-border bg-accent-subtle text-accent"
                  aria-hidden="true"
                >
                  <Icon className="h-4 w-4" strokeWidth={2} />
                </span>
                <span className="text-sm font-semibold text-pink tabular-nums">{step}</span>
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold tracking-[-0.015em] text-ink">
                {title}
              </h3>
              <p className="mt-2 text-base leading-relaxed text-ink-secondary">{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
