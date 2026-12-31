import { useEffect, useRef } from 'react'
import { RotateCcw } from 'lucide-react'

interface ResetConfirmDialogProps {
  open: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ResetConfirmDialog({ open, onConfirm, onCancel }: ResetConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const handleClose = () => {
    const dialog = dialogRef.current
    if (!dialog) return
    const result = dialog.returnValue
    // Reset returnValue so Esc/dismissal on a later open never inherits a stale value.
    dialog.returnValue = ''

    if (result === 'confirm') {
      onConfirm()
    } else {
      onCancel()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="reset-dialog-title"
      aria-describedby="reset-dialog-description"
      onClose={handleClose}
      className="m-auto w-[min(calc(100%-2rem),27rem)] rounded-xl border border-border-default bg-elevated p-0 text-ink shadow-[var(--shadow-dialog)]"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-unclear-border bg-unclear-bg text-unclear"
            aria-hidden="true"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2} />
          </span>
          <div>
            <h2
              id="reset-dialog-title"
              className="font-display text-lg font-bold tracking-[-0.015em] text-ink"
            >
              Reset all edits?
            </h2>
            <p
              id="reset-dialog-description"
              className="mt-1.5 text-sm leading-relaxed text-ink-secondary"
            >
              This will restore the original requirements, project brief, and clarification
              questions and clear all deliverable checkmarks. This cannot be undone.
            </p>
          </div>
        </div>

        <form method="dialog" className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="submit"
            value="cancel"
            autoFocus
            className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-[10px] border border-border-default bg-surface px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:border-border-strong hover:bg-subtle hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            value="confirm"
            className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-[10px] border border-error-border bg-error-bg px-4 py-2 text-sm font-semibold text-error transition-colors hover:border-error"
          >
            Reset edits
          </button>
        </form>
      </div>
    </dialog>
  )
}
