import { ArrowDownRight, FlaskConical } from 'lucide-react'
import { ProductPreviewIllustration } from './ProductPreviewIllustration.tsx'

interface HeroSectionProps {
  onStartAnalyzing?: () => void
  onPreviewFixture?: () => void
}

export function HeroSection({ onStartAnalyzing, onPreviewFixture }: HeroSectionProps) {
  return (
    <section className="br-surface-transition relative w-full overflow-hidden border-b border-border-default bg-canvas">
      {/* Subtle animated ambient background texture (behind content, non-interactive) */}
      <div
        className="br-ambient-texture pointer-events-none absolute inset-0 opacity-90"
        aria-hidden="true"
      />

      {/* Restrained floating decorative shapes with staggered vertical motion */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="br-float-a absolute -top-10 -right-12 h-48 w-48 rounded-[28px] border border-accent-border/60 sm:top-6 sm:right-[6%] sm:h-56 sm:w-56"
          style={{ backgroundColor: 'var(--float-tint-purple)' }}
        />
        <div
          className="br-float-b absolute bottom-8 -left-10 h-32 w-32 rounded-full border border-pink/25 sm:bottom-12 sm:left-[4%] sm:h-40 sm:w-40"
          style={{ backgroundColor: 'var(--float-tint-pink)' }}
        />
        <div
          className="br-float-c absolute top-16 left-[18%] hidden h-3 w-3 rounded-full bg-pink/60 lg:block"
        />
        <div
          className="br-float-b absolute right-[24%] bottom-10 hidden h-2.5 w-2.5 rounded-[3px] bg-accent/35 lg:block"
        />
        <div
          className="absolute -top-24 left-1/2 hidden h-72 w-[36rem] -translate-x-1/2 rounded-full opacity-50 blur-3xl sm:block"
          style={{
            background:
              'radial-gradient(ellipse at center, var(--float-tint-purple) 0%, transparent 70%)',
          }}
        />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-18 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-14 lg:py-22">
        <div className="text-left">
          <p className="br-enter inline-flex items-center gap-2 rounded-full border border-border-default bg-surface px-3.5 py-1 text-sm font-medium text-ink-secondary shadow-[var(--shadow-card)]">
            <span className="h-2 w-2 rounded-full bg-pink" aria-hidden="true" />
            <span>Structured Project Scoping</span>
          </p>

          <h1
            id="main-heading"
            tabIndex={-1}
            className="br-enter br-delay-1 mt-5 font-display font-bold tracking-[-0.03em] text-ink outline-none [text-wrap:balance]"
            style={{
              fontSize: 'clamp(2.25rem, 1.75rem + 1.6vw, 2.75rem)',
              lineHeight: 1.12,
            }}
          >
            Turn unclear requests into{' '}
            <span className="text-accent-interactive">clear project plans.</span>
          </h1>

          <p className="br-enter br-delay-2 mt-4 max-w-[54ch] text-base leading-[1.68] text-ink-secondary [text-wrap:pretty]">
            BriefReady analyses client requests, identifies missing information and unsupported
            assumptions, and creates structured project briefs before development begins.
          </p>

          <div className="br-enter br-delay-3 mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#request-input"
              onClick={onStartAnalyzing}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg shadow-[var(--shadow-card)] transition-[background-color,box-shadow,transform] duration-150 hover:-translate-y-[1px] hover:bg-accent-hover hover:shadow-[var(--shadow-hover)] active:translate-y-0 active:scale-[0.99]"
            >
              <span>Analyze a request</span>
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            </a>

            {onPreviewFixture && (
              <button
                type="button"
                onClick={onPreviewFixture}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-border-default bg-surface px-4 py-2.5 text-sm font-medium text-ink shadow-[var(--shadow-card)] transition-[border-color,background-color,box-shadow,transform] duration-150 hover:-translate-y-[1px] hover:border-border-strong hover:bg-subtle hover:shadow-[var(--shadow-hover)] active:translate-y-0 active:scale-[0.99]"
              >
                <FlaskConical className="h-4 w-4 text-accent-interactive" aria-hidden="true" />
                <span>Preview sample brief</span>
              </button>
            )}
          </div>
        </div>

        <div className="br-enter br-delay-2">
          <ProductPreviewIllustration />
        </div>
      </div>
    </section>
  )
}
