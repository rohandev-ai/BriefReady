import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import {
  applyResolvedTheme,
  getStoredThemePreference,
  getSystemPrefersDark,
  persistThemePreference,
  resolveTheme,
  type ThemePreference,
} from '../utils/theme.ts'

interface ThemeOption {
  value: ThemePreference
  label: string
  ariaLabel: string
  icon: LucideIcon
}

const THEME_OPTIONS: readonly ThemeOption[] = [
  { value: 'light', label: 'Light', ariaLabel: 'Light theme', icon: Sun },
  { value: 'dark', label: 'Dark', ariaLabel: 'Dark theme', icon: Moon },
  { value: 'system', label: 'System', ariaLabel: 'System theme', icon: Monitor },
]

export function ThemeToggle() {
  const [preference, setPreference] = useState<ThemePreference>(() => getStoredThemePreference())
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    const apply = (systemDark: boolean) => {
      const resolved = resolveTheme(preference, systemDark)
      applyResolvedTheme(document.documentElement, resolved, preference)
    }

    apply(getSystemPrefersDark())

    if (preference !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event: MediaQueryListEvent) => {
      apply(event.matches)
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => {
      mediaQuery.removeEventListener('change', handleChange)
    }
  }, [preference])

  const selectTheme = (next: ThemePreference) => {
    setPreference(next)
    persistThemePreference(next)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % THEME_OPTIONS.length
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = THEME_OPTIONS.length - 1
    }

    if (nextIndex === null) return
    event.preventDefault()
    selectTheme(THEME_OPTIONS[nextIndex].value)
    buttonRefs.current[nextIndex]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className="br-surface-transition inline-flex shrink-0 items-center rounded-[10px] border border-border-default bg-subtle p-0.5"
    >
      {THEME_OPTIONS.map(({ value, label, ariaLabel, icon: Icon }, index) => {
        const isSelected = preference === value

        return (
          <button
            key={value}
            ref={(node) => {
              buttonRefs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={ariaLabel}
            title={label}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => selectTheme(value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[8px] transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.94] ${
              isSelected
                ? 'bg-accent text-accent-fg shadow-[var(--shadow-card)]'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}
