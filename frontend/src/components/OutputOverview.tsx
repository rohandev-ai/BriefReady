import { ProductPreviewIllustration } from './ProductPreviewIllustration.tsx'

const STEPS = [
  {
    num: '01',
    title: 'Evidence-checked requirements',
    description:
      'Separates confirmed requirements from unclear topics, missing details, and unsupported assumptions—each verified against verbatim quotes.',
  },
  {
    num: '02',
    title: 'Custom client questions',
    description:
      'Drafts prioritized follow-up questions, lets you edit or add your own questions, and copies the whole list cleanly for email.',
  },
  {
    num: '03',
    title: 'Editable brief & full checklist',
    description:
      'Assembles a client-ready project brief plus a final complete checklist where checked items turn green with clear visual sign-off.',
  },
] as const

export function OutputOverview() {
  return (
    <section
      id="outputs"
      aria-labelledby="outputs-heading"
      className="w-full scroll-mt-20 border-t border-border-default bg-sidebar"
    >
      <div className="w-full px-4 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div>
            <h2
              id="outputs-heading"
              className="font-display text-2xl font-medium tracking-[-0.02em] text-ink sm:text-[1.75rem]"
            >
              How BriefReady breaks down a request
            </h2>
            <p className="mt-1.5 max-w-[64ch] text-base leading-relaxed text-ink-secondary">
              Every requirement stays tied to the words your client actually wrote — so nothing
              gets quietly assumed.
            </p>
          </div>
        </div>

        <div className="mt-7">
          <ProductPreviewIllustration />
        </div>

        <ol
          role="list"
          className="mt-9 grid grid-cols-1 gap-8 border-t border-border-default pt-8 md:grid-cols-3"
        >
          {STEPS.map(({ num, title, description }) => (
            <li key={title}>
              <span className="font-mono text-xs text-ink-muted tabular-nums">{num}</span>
              <h3 className="mt-2 text-base font-semibold tracking-[-0.01em] text-ink">{title}</h3>
              <p className="mt-1.5 text-sm leading-[1.65] text-ink-secondary">{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
