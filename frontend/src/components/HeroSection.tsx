export function HeroSection() {
  return (
    <section className="w-full px-4 pt-9 pb-5 sm:px-8 sm:pt-12 sm:pb-7 lg:px-12">
      <h1
        id="main-heading"
        tabIndex={-1}
        className="br-enter font-display font-medium tracking-[-0.025em] text-ink outline-none [text-wrap:balance]"
        style={{
          fontSize: 'clamp(2.125rem, 1.55rem + 1.9vw, 3rem)',
          lineHeight: 1.08,
        }}
      >
        Turn messy client requests into clear project briefs.
      </h1>

      <p className="br-enter br-delay-1 mt-3 max-w-[72ch] text-base leading-[1.65] text-ink-secondary [text-wrap:pretty]">
        Paste an email, chat thread, or call notes. BriefReady checks every requirement against
        exact quotes, flags missing decisions and assumptions, and builds an editable brief and
        kickoff checklist.
      </p>
    </section>
  )
}
