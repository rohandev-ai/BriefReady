import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowLeft, GripVertical } from 'lucide-react'
import {
  DEFAULT_SIDEBAR_WIDTH,
  MAX_SIDEBAR_WIDTH,
  MIN_SIDEBAR_WIDTH,
  clampSidebarWidth,
} from '../../utils/sidebarLayout.ts'

export interface OutlineSectionItem {
  id: string
  label: string
  count?: number
  countDisplay?: string
  accentClass?: string
}

interface ResultsOutlineNavProps {
  items: readonly OutlineSectionItem[]
  width: number
  collapsed?: boolean
  onWidthChange: (nextWidth: number) => void
  onBackToInput?: () => void
}

export function ResultsOutlineNav({
  items,
  width,
  collapsed = false,
  onWidthChange,
  onBackToInput,
}: ResultsOutlineNavProps) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '')
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef<{ startX: number; startWidth: number } | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return
    }

    const targets = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null)

    if (targets.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id)
        }
      },
      { rootMargin: '-84px 0px -58% 0px', threshold: [0, 0.2, 0.5] },
    )

    for (const el of targets) observer.observe(el)
    return () => observer.disconnect()
  }, [items])

  useEffect(() => {
    if (!isDragging) return
    const previousUserSelect = document.body.style.userSelect
    const previousCursor = document.body.style.cursor
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'col-resize'
    return () => {
      document.body.style.userSelect = previousUserSelect
      document.body.style.cursor = previousCursor
    }
  }, [isDragging])

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStartRef.current = { startX: event.clientX, startWidth: width }
    setIsDragging(true)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return
    const deltaX = event.clientX - dragStartRef.current.startX
    onWidthChange(clampSidebarWidth(dragStartRef.current.startWidth + deltaX))
  }

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    dragStartRef.current = null
    setIsDragging(false)
  }

  const handleSeparatorKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 32 : 16
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      onWidthChange(clampSidebarWidth(width + step))
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      onWidthChange(clampSidebarWidth(width - step))
    } else if (event.key === 'Home') {
      event.preventDefault()
      onWidthChange(MIN_SIDEBAR_WIDTH)
    } else if (event.key === 'End') {
      event.preventDefault()
      onWidthChange(MAX_SIDEBAR_WIDTH)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      onWidthChange(DEFAULT_SIDEBAR_WIDTH)
    }
  }

  return (
    <>
      {/* Full-width sticky jump strip on mobile & tablet */}
      <nav
        aria-label="Results sections"
        className="no-print sticky top-14 z-20 w-full overflow-x-auto border-b border-border-default bg-sidebar/95 px-4 py-2.5 backdrop-blur-sm sm:px-6 lg:hidden"
      >
        <ul className="flex w-max items-center gap-1.5">
          {items.map(({ id, label, count, countDisplay }) => {
            const isActive = activeId === id
            const badge = countDisplay ?? (typeof count === 'number' ? String(count) : undefined)
            return (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={() => setActiveId(id)}
                  className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 py-1 text-sm whitespace-nowrap transition-colors ${
                    isActive
                      ? 'border-ink bg-accent font-medium text-accent-fg'
                      : 'border-border-default bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                  }`}
                >
                  <span>{label}</span>
                  {badge !== undefined && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isActive ? 'opacity-80' : 'text-ink-muted'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </a>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Docked, resizable ChatGPT/Claude-style left sidebar on desktop */}
      {!collapsed && (
        <aside
          aria-label="Results sidebar"
          style={{ width: `${width}px` }}
          className="no-print relative hidden shrink-0 border-r border-border-default bg-sidebar lg:block"
        >
          <div className="sticky top-14 flex h-[calc(100svh-3.5rem)] flex-col overflow-y-auto px-3 py-4">
            {onBackToInput && (
              <button
                type="button"
                onClick={onBackToInput}
                className="mb-4 flex w-full cursor-pointer items-center gap-2 rounded-lg border border-border-default bg-surface px-3 py-2 text-sm font-medium text-ink transition-colors hover:border-border-strong hover:bg-subtle"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">New request</span>
              </button>
            )}

            <nav aria-label="On this page" className="flex flex-1 flex-col">
              <p className="mb-2 px-2.5 text-xs font-medium tracking-[0.04em] text-ink-muted uppercase">
                On this page
              </p>
              <ul className="flex flex-col gap-0.5">
                {items.map(({ id, label, count, countDisplay, accentClass }) => {
                  const isActive = activeId === id
                  const badge =
                    countDisplay ?? (typeof count === 'number' ? String(count) : undefined)
                  return (
                    <li key={id}>
                      <a
                        href={`#${id}`}
                        onClick={() => setActiveId(id)}
                        aria-current={isActive ? 'location' : undefined}
                        className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors ${
                          isActive
                            ? 'bg-subtle font-medium text-ink'
                            : 'text-ink-secondary hover:bg-subtle/70 hover:text-ink'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          {accentClass && (
                            <span
                              className={`h-2 w-2 shrink-0 rounded-full ${accentClass}`}
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">{label}</span>
                        </span>
                        {badge !== undefined && (
                          <span className="shrink-0 font-mono text-xs text-ink-muted tabular-nums">
                            {badge}
                          </span>
                        )}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </nav>

            <p className="mt-4 border-t border-border-default pt-3 px-2.5 text-xs text-ink-muted">
              Drag right edge to resize · Double-click to reset
            </p>
          </div>

          {/* Interactive left/right drag handle */}
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-label="Resize left navigation sidebar"
            aria-valuemin={MIN_SIDEBAR_WIDTH}
            aria-valuemax={MAX_SIDEBAR_WIDTH}
            aria-valuenow={width}
            title="Drag left or right to resize sidebar (double-click to reset)"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onDoubleClick={() => onWidthChange(DEFAULT_SIDEBAR_WIDTH)}
            onKeyDown={handleSeparatorKeyDown}
            className={`group absolute inset-y-0 -right-1.5 z-20 flex w-3 cursor-col-resize items-center justify-center touch-none focus-visible:outline-none ${
              isDragging ? 'bg-accent-interactive/15' : ''
            }`}
          >
            <span
              className={`h-full w-[2px] transition-colors ${
                isDragging
                  ? 'bg-accent-interactive'
                  : 'bg-transparent group-hover:bg-accent-interactive/70 group-focus-visible:bg-accent-interactive'
              }`}
              aria-hidden="true"
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none sticky top-1/2 -translate-y-1/2 rounded-full border border-border-default bg-surface p-0.5 text-ink-muted shadow-[var(--shadow-card)] transition-opacity ${
                isDragging ? 'opacity-100 text-accent-interactive' : 'opacity-0 group-hover:opacity-100'
              }`}
            >
              <GripVertical className="h-3.5 w-3.5" />
            </span>
          </div>
        </aside>
      )}
    </>
  )
}
