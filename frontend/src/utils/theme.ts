export const THEME_STORAGE_KEY = 'briefready-theme'

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export interface StorageLike {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

export interface ThemeRootLike {
  classList: {
    toggle: (token: string, force?: boolean) => boolean | void
  }
  dataset: Record<string, string | undefined>
  style: {
    colorScheme: string
  }
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system'
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === 'system') {
    return systemPrefersDark ? 'dark' : 'light'
  }
  return preference
}

export function getStoredThemePreference(storage?: StorageLike | null): ThemePreference {
  const target =
    storage !== undefined
      ? storage
      : typeof globalThis.localStorage !== 'undefined'
        ? globalThis.localStorage
        : null

  if (!target) return 'system'

  try {
    const raw = target.getItem(THEME_STORAGE_KEY)
    return isThemePreference(raw) ? raw : 'system'
  } catch {
    return 'system'
  }
}

export function persistThemePreference(
  preference: ThemePreference,
  storage?: StorageLike | null,
): boolean {
  const target =
    storage !== undefined
      ? storage
      : typeof globalThis.localStorage !== 'undefined'
        ? globalThis.localStorage
        : null

  if (!target) return false

  try {
    target.setItem(THEME_STORAGE_KEY, preference)
    return true
  } catch {
    return false
  }
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function applyResolvedTheme(
  root: ThemeRootLike,
  resolved: ResolvedTheme,
  preference: ThemePreference,
): void {
  root.classList.toggle('dark', resolved === 'dark')
  root.dataset.theme = resolved
  root.dataset.themePreference = preference
  root.style.colorScheme = resolved
}
