import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Check, Copy } from 'lucide-react'

type CopyState = 'idle' | 'copied' | 'failed'

interface CopyButtonProps {
  /** Called synchronously on click to read the latest text to copy. */
  getText: () => string
  /** Accessible name describing what will be copied. */
  ariaLabel: string
  /** Optional visible button label. When omitted, renders as an icon-only button. */
  label?: string
  variant?: 'subtle' | 'secondary' | 'primary' | 'on-cover'
  className?: string
}

let lastAnnouncement = ''

export function CopyButton({
  getText,
  ariaLabel,
  label,
  variant = 'subtle',
  className = '',
}: CopyButtonProps) {
  const [status, setStatus] = useState<CopyState>('idle')
  const [announcement, setAnnouncement] = useState('')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const report = (ok: boolean) => {
    if (timerRef.current !== null) clearTimeout(timerRef.current)
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)

    const baseMessage = ok ? 'Copied' : 'Copy failed'
    // VoiceOver skips identical consecutive live-region announcements.
    const nextMessage = baseMessage === lastAnnouncement ? `${baseMessage}\u00A0` : baseMessage
    lastAnnouncement = nextMessage

    setStatus(ok ? 'copied' : 'failed')
    setAnnouncement('')
    rafRef.current = requestAnimationFrame(() => {
      setAnnouncement(nextMessage)
    })

    timerRef.current = setTimeout(() => {
      setStatus('idle')
      setAnnouncement('')
    }, 2200)
  }

  const handleCopy = async () => {
    const text = getText()
    if (!text) {
      report(false)
      return
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard API unavailable')
      }
      await navigator.clipboard.writeText(text)
      report(true)
    } catch {
      report(false)
    }
  }

  const variantClasses =
    variant === 'on-cover'
      ? 'bg-brief-cover-text px-4 py-2.5 text-brief-cover font-semibold shadow-[var(--shadow-card)] hover:-translate-y-[1px] hover:bg-white active:translate-y-0 active:scale-[0.99] focus-visible:outline-brief-cover-accent'
      : variant === 'primary'
        ? 'bg-accent px-4 py-2 text-accent-fg font-semibold shadow-[var(--shadow-card)] hover:-translate-y-[1px] hover:bg-accent-hover hover:shadow-[var(--shadow-hover)] active:translate-y-0 active:scale-[0.99]'
        : variant === 'secondary'
          ? 'border border-border-default bg-surface px-3.5 py-2 text-ink hover:border-border-strong hover:bg-subtle'
          : 'px-2.5 py-1 text-ink-secondary hover:bg-subtle hover:text-ink'

  const statusClasses =
    status === 'copied'
      ? variant === 'on-cover'
        ? 'border border-brief-cover-accent bg-brief-cover-surface text-brief-cover-text'
        : 'border border-confirmed-border bg-confirmed-bg text-confirmed'
      : status === 'failed'
        ? 'border border-error-border bg-error-bg text-error'
        : variantClasses

  const feedbackText = status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy failed' : ''

  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={label ? undefined : ariaLabel}
        className={`inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center gap-1.5 rounded-[10px] text-sm font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ${
          status === 'idle'
            ? variantClasses
            : `${statusClasses} ${
                variant === 'subtle'
                  ? 'px-2.5 py-1'
                  : variant === 'on-cover'
                    ? 'px-4 py-2.5'
                    : variant === 'primary'
                      ? 'px-4 py-2'
                      : 'px-3.5 py-2'
              }`
        } ${className}`}
      >
        {status === 'copied' ? (
          <Check className="br-pop h-4 w-4 shrink-0" aria-hidden="true" />
        ) : status === 'failed' ? (
          <AlertCircle className="br-pop h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        {label && (
          <span>
            {status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy failed' : label}
          </span>
        )}
      </button>

      {/* Live region kept outside the button so screen readers reliably announce outcomes. */}
      <span
        role="status"
        className={`text-sm font-medium transition-opacity duration-150 ${
          !label && status !== 'idle' ? 'opacity-100' : 'visually-hidden opacity-0'
        } ${status === 'copied' ? 'text-confirmed' : status === 'failed' ? 'text-error' : ''}`}
      >
        {announcement || (!label && status !== 'idle' ? feedbackText : '')}
      </span>
    </span>
  )
}
