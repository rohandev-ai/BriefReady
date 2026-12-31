/**
 * Restrained editorial before/after example illustrating how BriefReady
 * separates confirmed statements, unclear topics, missing details, and assumptions.
 * Purely illustrative — never presented as live AI output.
 */
export function ProductPreviewIllustration() {
  const rows = [
    {
      label: 'Website redesign & booking',
      status: 'Confirmed',
      dot: 'bg-confirmed-accent',
    },
    {
      label: 'Deposit rules & CRM scope',
      status: 'Unclear',
      dot: 'bg-unclear-accent',
    },
    {
      label: 'Payment provider & approver',
      status: 'Missing',
      dot: 'bg-missing-accent',
    },
    {
      label: 'Do not assume: Stripe checkout',
      status: 'Warning',
      dot: 'bg-assumption-accent',
    },
  ] as const

  return (
    <figure
      aria-label="Illustrative example showing a client message organized into confirmed, unclear, missing, and assumption items."
      className="overflow-hidden rounded-xl border border-border-default bg-surface"
    >
      <div className="grid grid-cols-1 divide-y divide-border-default md:grid-cols-2 md:divide-x md:divide-y-0">
        {/* Left: Raw message */}
        <div className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <p className="font-mono text-xs text-ink-muted">Original message</p>
            <blockquote className="mt-3 font-display text-lg leading-[1.55] text-ink italic">
              &ldquo;Need a modern redesign before Q3 with consultation booking, online deposits,
              and maybe CRM later.&rdquo;
            </blockquote>
          </div>
          <p className="mt-5 text-sm text-ink-muted">
            Illustrative example — live results come strictly from your request.
          </p>
        </div>

        {/* Right: Clean monochrome triage with tiny semantic dots */}
        <div className="divide-y divide-border-default" aria-hidden="true">
          {rows.map(({ label, status, dot }) => (
            <div
              key={label}
              className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm"
            >
              <span className="truncate font-medium text-ink">{label}</span>
              <span className="inline-flex shrink-0 items-center gap-2 text-ink-secondary">
                <span className={`h-2 w-2 rounded-full ${dot}`} />
                <span>{status}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </figure>
  )
}
