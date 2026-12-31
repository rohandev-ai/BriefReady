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
      { rootMargin: '-96px 0px -60% 0px', threshold: [0, 0.2, 0.5] },
    )

    for (const el of targets) observer.observe(el)
    return () => observer.disconnect()
  }, [items])

  return (
    <>
      {/* Compact horizontal jump strip for mobile and tablet */}
      <nav
        aria-label="Results sections"
        className="-mx-4 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:hidden"
      >
        <ul className="flex w-max items-center gap-1.5">
          {items.map(({ id, label, count }) => {
            const isActive = activeId === id
            return (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={() => setActiveId(id)}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'border-accent bg-accent text-accent-fg shadow-[var(--shadow-card)]'
                      : 'border-border-default bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                  }`}
                >
                  <span>{label}</span>
                  {typeof count === 'number' && (
                    <span
                      className={`text-sm tabular-nums ${
                        isActive ? 'opacity-85' : 'text-ink-muted'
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

      {/* Sticky desktop outline rail */}
      <aside className="hidden lg:block">
        <nav
          aria-label="Results outline"
          className="sticky top-20 flex flex-col gap-1 border-l-2 border-border-default pl-3"
        >
          <p className="mb-1.5 px-2 text-sm font-semibold text-ink-muted">Jump to section</p>
          <ul className="flex flex-col gap-0.5">
            {items.map(({ id, label, count, accentClass }, index) => {
              const isActive = activeId === id
              return (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={() => setActiveId(id)}
                    aria-current={isActive ? 'location' : undefined}
                    className={`flex items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-sm transition-colors duration-150 ${
                      isActive
                        ? 'bg-accent-subtle font-semibold text-accent-interactive'
                        : 'text-ink-secondary hover:bg-subtle hover:text-ink'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {accentClass ? (
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${accentClass}`}
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="w-4 shrink-0 text-sm text-ink-muted tabular-nums">
                          {index + 1}
                        </span>
                      )}
                      <span className="truncate">{label}</span>
                    </span>
                    {typeof count === 'number' && (
                      <span
                        className={`shrink-0 text-sm tabular-nums ${
                          isActive ? 'text-accent-interactive' : 'text-ink-muted'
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
      </aside>
    </>
  )
}
