import { BriefReadyLogo } from './BriefReadyLogo.tsx'
import { ThemeToggle } from './ThemeToggle.tsx'

interface NavbarProps {
  activeView?: 'input' | 'results'
  onNavigateHome?: () => void
  onPreviewFixture?: () => void
}

export function Navbar({ activeView = 'input', onNavigateHome, onPreviewFixture }: NavbarProps) {
  const handleHomeClick = () => {
    if (activeView === 'results' && onNavigateHome) {
      onNavigateHome()
    }
  }

  return (
    <header className="no-print sticky top-0 z-20 border-b border-border-default bg-canvas/92 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <a
          href="#top"
          onClick={handleHomeClick}
          className="flex min-w-0 items-center rounded-md transition-opacity hover:opacity-80"
        >
          <BriefReadyLogo showDescriptor />
        </a>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <nav aria-label="Primary">
            <ul className="flex items-center gap-1 sm:gap-1.5">
              {activeView === 'results' ? (
                <>
                  <li>
                    <a
                      href="#analysis-overview"
                      className="inline-flex min-h-8 items-center rounded-md px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:text-ink"
                    >
                      Overview
                    </a>
                  </li>
                  <li>
                    <a
                      href="#project-brief"
                      className="inline-flex min-h-8 items-center rounded-md px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:text-ink"
                    >
                      Brief
                    </a>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <a
                      href="#outputs"
                      className="hidden min-h-8 items-center rounded-md px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:text-ink sm:inline-flex"
                    >
                      How it works
                    </a>
                  </li>
                  {onPreviewFixture && (
                    <li>
                      <button
                        type="button"
                        onClick={onPreviewFixture}
                        className="inline-flex min-h-8 cursor-pointer items-center rounded-md px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
                      >
                        Sample brief
                      </button>
                    </li>
                  )}
                </>
              )}
            </ul>
          </nav>

          <span className="h-4 w-px bg-border-default" aria-hidden="true" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
