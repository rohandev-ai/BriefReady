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
    title: 'Plain-language client questions',
    description:
      'Drafts prioritized follow-up questions you can copy directly into an email to resolve open scope decisions before kickoff.',
  },
  {
    num: '03',
    title: 'Editable project brief',
    description:
      'Assembles a clean, client-ready brief and deliverables checklist you can refine in place and copy cleanly.',
  },
] as const

export function OutputOverview() {
  return (
    <section
      id="outputs"
      aria-labelledby="outputs-heading"
      className="w-full scroll-mt-20 border-t border-border-default bg-subtle/50"
    >
      <div className="mx-auto w-full max-w-5xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="max-w-2xl">
          <h2
            id="outputs-heading"
            className="font-display text-2xl font-medium tracking-[-0.02em] text-ink sm:text-[1.75rem]"
          >
            How BriefReady breaks down a request
          </h2>
          <p className="mt-2 text-base leading-relaxed text-ink-secondary">
            Every claim stays tied to the words your client actually wrote — so nothing gets
            quietly assumed.
          </p>
        </div>

        <div className="mt-7">
          <ProductPreviewIllustration />
        </div>

        <ol
          role="list"
          className="mt-10 grid grid-cols-1 gap-8 border-t border-border-default pt-8 md:grid-cols-3"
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
