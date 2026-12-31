export function HeroSection() {
  return (
    <section className="mx-auto w-full max-w-3xl px-4 pt-12 pb-7 text-left sm:px-6 sm:pt-16 sm:pb-9">
      <h1
        id="main-heading"
        tabIndex={-1}
        className="br-enter font-display font-medium tracking-[-0.025em] text-ink outline-none [text-wrap:balance]"
        style={{
          fontSize: 'clamp(2.125rem, 1.55rem + 2vw, 3rem)',
          lineHeight: 1.1,
        }}
      >
        Turn messy client requests into clear project briefs.
      </h1>

      <p className="br-enter br-delay-1 mt-3.5 max-w-[58ch] text-base leading-[1.65] text-ink-secondary [text-wrap:pretty]">
        Paste an email, chat thread, or call notes. BriefReady checks every requirement against
        exact quotes, separates assumptions from facts, and drafts an editable brief before kickoff.
      </p>
    </section>
  )
}
