import { PanelLeft } from 'lucide-react'
import { BriefReadyLogo } from './BriefReadyLogo.tsx'
import { ThemeToggle } from './ThemeToggle.tsx'

interface NavbarProps {
  activeView?: 'input' | 'results'
  sidebarCollapsed?: boolean
  onToggleSidebar?: () => void
  onNavigateHome?: () => void
  onPreviewFixture?: () => void
}

export function Navbar({
  activeView = 'input',
  sidebarCollapsed = false,
  onToggleSidebar,
  onNavigateHome,
  onPreviewFixture,
}: NavbarProps) {
  const handleHomeClick = () => {
    if (activeView === 'results' && onNavigateHome) {
      onNavigateHome()
    }
  }

  return (
    <header className="no-print sticky top-0 z-30 h-14 w-full border-b border-border-default bg-canvas/95 backdrop-blur-sm">
      <div className="flex h-full w-full items-center justify-between gap-4 px-4 sm:px-6">
        {/* Far left: optional sidebar toggle + brand logo flush left */}
        <div className="flex min-w-0 items-center gap-2.5">
          {activeView === 'results' && onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
              aria-pressed={!sidebarCollapsed}
              title={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
              className="hidden h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-subtle hover:text-ink lg:inline-flex"
            >
              <PanelLeft className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
            </button>
          )}
          <a
            href="#top"
            onClick={handleHomeClick}
            className="flex min-w-0 items-center rounded-md transition-opacity hover:opacity-80"
          >
            <BriefReadyLogo showDescriptor />
          </a>
        </div>

        {/* Far right: navigation actions & theme controls */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <nav aria-label="Primary">
            <ul className="flex items-center gap-1 sm:gap-1.5">
              {activeView === 'results' ? (
                <>
                  <li>
                    <a
                      href="#analysis-overview"
                      className="inline-flex min-h-8 items-center rounded-lg px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
                    >
                      Overview
                    </a>
                  </li>
                  <li>
                    <a
                      href="#project-brief"
                      className="inline-flex min-h-8 items-center rounded-lg px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
                    >
                      Brief
                    </a>
                  </li>
                  <li>
                    <a
                      href="#project-checklist"
                      className="hidden min-h-8 items-center rounded-lg px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink sm:inline-flex"
                    >
                      Checklist
                    </a>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <a
                      href="#outputs"
                      className="hidden min-h-8 items-center rounded-lg px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink sm:inline-flex"
                    >
                      How it works
                    </a>
                  </li>
                  {onPreviewFixture && (
                    <li>
                      <button
                        type="button"
                        onClick={onPreviewFixture}
                        className="inline-flex min-h-8 cursor-pointer items-center rounded-lg px-2.5 py-1 text-sm text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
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
