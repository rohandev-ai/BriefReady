import { AlertCircle, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react'

/**
 * Static illustrative diagram showing how BriefReady structures raw client notes.
 * Purely illustrative — never presented as live AI output.
 */
export function ProductPreviewIllustration() {
  return (
    <figure
      aria-label="Illustrative example showing a raw client message organized into confirmed requirements, unclear items, missing details, and unsupported assumptions."
      className="br-surface-transition overflow-hidden rounded-xl border border-border-default bg-surface shadow-[var(--shadow-elevated)] hover:shadow-[var(--shadow-hover)]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border-default bg-subtle px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          <span className="h-2 w-2 rounded-full bg-pink" aria-hidden="true" />
          <span>Analysis preview</span>
        </div>
        <span className="rounded-[8px] border border-border-default bg-surface px-2.5 py-0.5 text-sm font-medium text-ink-muted">
          Illustrative
        </span>
      </div>

      {/* Raw excerpt */}
      <div className="border-b border-border-default px-4 py-3.5 sm:px-5">
        <p className="text-sm font-medium text-ink-muted">Client note</p>
        <p className="mt-1 text-base leading-relaxed text-ink-secondary italic">
          &ldquo;Need a modern redesign before Q3 with booking, online deposits, and maybe CRM
          later.&rdquo;
        </p>
      </div>

      {/* Structured output ledger */}
      <div className="flex flex-col gap-2 p-4 sm:p-5" aria-hidden="true">
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-confirmed-border bg-confirmed-bg px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-confirmed" strokeWidth={2} />
            <span className="truncate text-sm font-medium text-ink">
              Website redesign &amp; booking
            </span>
          </div>
          <span className="shrink-0 text-sm font-semibold text-confirmed">Confirmed</span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-unclear-border bg-unclear-bg px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-unclear" strokeWidth={2} />
            <span className="truncate text-sm font-medium text-ink">
              Deposit rules &amp; CRM scope
            </span>
          </div>
          <span className="shrink-0 text-sm font-semibold text-unclear">Unclear</span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-missing-border bg-missing-bg px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-missing" strokeWidth={2} />
            <span className="truncate text-sm font-medium text-ink">
              Payment provider &amp; approver
            </span>
          </div>
          <span className="shrink-0 text-sm font-semibold text-missing">Missing</span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-dashed border-assumption-border bg-assumption-bg px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-assumption" strokeWidth={2} />
            <span className="truncate text-sm font-medium text-ink">
              Do not assume: Stripe checkout
            </span>
          </div>
          <span className="shrink-0 text-sm font-semibold text-assumption">Warning</span>
        </div>
      </div>

      <figcaption className="border-t border-border-default bg-subtle px-4 py-2.5 text-sm text-ink-muted sm:px-5">
        Confirmed items require exact quotes from the request.
      </figcaption>
    </figure>
  )
}
