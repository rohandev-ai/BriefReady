import { useEffect, useState } from 'react'

export interface OutlineSectionItem {
  id: string
  label: string
  count?: number
  accentClass?: string
}

interface ResultsOutlineNavProps {
  items: readonly OutlineSectionItem[]
}

export function ResultsOutlineNav({ items }: ResultsOutlineNavProps) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? '')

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
      { rootMargin: '-92px 0px -60% 0px', threshold: [0, 0.2, 0.5] },
    )

    for (const el of targets) observer.observe(el)
    return () => observer.disconnect()
  }, [items])

  return (
    <>
      {/* Clean horizontal jump bar for mobile and tablet */}
      <nav
        aria-label="Results sections"
        className="no-print -mx-4 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:hidden"
      >
        <ul className="flex w-max items-center gap-1.5">
          {items.map(({ id, label, count }) => {
            const isActive = activeId === id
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
                  {typeof count === 'number' && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isActive ? 'opacity-80' : 'text-ink-muted'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </a>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Quiet editorial left outline rail on desktop */}
      <aside className="no-print hidden lg:block">
        <nav
          aria-label="Results outline"
          className="sticky top-20 flex flex-col gap-0.5 border-l border-border-default"
        >
          <p className="mb-2 pl-3.5 text-sm font-medium text-ink-muted">On this page</p>
          <ul className="flex flex-col">
            {items.map(({ id, label, count, accentClass }) => {
              const isActive = activeId === id
              return (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={() => setActiveId(id)}
                    aria-current={isActive ? 'location' : undefined}
                    className={`-ml-px flex items-center justify-between gap-2 border-l-2 py-1.5 pr-2 pl-3.5 text-sm transition-colors ${
                      isActive
                        ? 'border-ink font-medium text-ink'
                        : 'border-transparent text-ink-muted hover:border-border-strong hover:text-ink'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {accentClass && (
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${accentClass}`}
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{label}</span>
                    </span>
                    {typeof count === 'number' && (
                      <span className="shrink-0 font-mono text-xs text-ink-muted tabular-nums">
                        {count}
                      </span>
                    )}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
      </aside>
    </>
  )
}
