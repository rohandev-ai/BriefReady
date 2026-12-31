import { BriefReadyLogo } from './BriefReadyLogo.tsx'
import { ThemeToggle } from './ThemeToggle.tsx'

interface NavbarProps {
  activeView?: 'input' | 'results'
  onNavigateHome?: () => void
}

export function Navbar({ activeView = 'input', onNavigateHome }: NavbarProps) {
  const handleHomeClick = () => {
    if (activeView === 'results' && onNavigateHome) {
      onNavigateHome()
    }
  }

  return (
    <header className="br-surface-transition sticky top-0 z-20 border-b border-border-default bg-surface/95 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6">
        <a
          href="#top"
          onClick={handleHomeClick}
          className="flex min-w-0 items-center rounded-[8px] transition-opacity hover:opacity-85"
        >
          <BriefReadyLogo />
        </a>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3.5">
          <nav aria-label="Primary">
            <ul className="flex items-center gap-0.5 sm:gap-1.5">
              {activeView === 'results' ? (
                <>
                  <li>
                    <a
                      href="#analysis-overview"
                      className="inline-flex min-h-9 items-center rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink sm:px-3"
                    >
                      Overview
                    </a>
                  </li>
                  <li>
                    <a
                      href="#project-brief"
                      className="inline-flex min-h-9 items-center rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink sm:px-3"
                    >
                      Brief
                    </a>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <a
                      href="#request-input"
                      className="inline-flex min-h-9 items-center rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink sm:px-3"
                    >
                      Analyze
                    </a>
                  </li>
                  <li>
                    <a
                      href="#outputs"
                      className="inline-flex min-h-9 items-center rounded-[8px] px-2.5 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink sm:px-3"
                    >
                      Outputs
                    </a>
                  </li>
                </>
              )}
            </ul>
          </nav>

          <span className="hidden h-5 w-px bg-border-default sm:inline-block" aria-hidden="true" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
