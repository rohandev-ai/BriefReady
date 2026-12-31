import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it } from 'node:test'
import {
  THEME_STORAGE_KEY,
  applyResolvedTheme,
  getStoredThemePreference,
  isThemePreference,
  persistThemePreference,
  resolveTheme,
  type StorageLike,
  type ThemeRootLike,
} from '../src/utils/theme.ts'

const INDEX_HTML_PATH = resolve(import.meta.dirname, '../index.html')
const INDEX_CSS_PATH = resolve(import.meta.dirname, '../src/index.css')
const FAVICON_PATH = resolve(import.meta.dirname, '../public/favicon.svg')

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & {
  dump: () => Record<string, string>
} {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
    dump: () => Object.fromEntries(data.entries()),
  }
}

function createFakeRoot(): ThemeRootLike & { classes: Set<string> } {
  const classes = new Set<string>()
  return {
    classes,
    classList: {
      toggle: (token, force) => {
        if (force === undefined) {
          if (classes.has(token)) {
            classes.delete(token)
            return false
          }
          classes.add(token)
          return true
        }
        if (force) classes.add(token)
        else classes.delete(token)
        return force
      },
    },
    dataset: {},
    style: { colorScheme: '' },
  }
}

describe('Theme system and persistence (Phase 10.2)', () => {
  it('validates allowed theme preferences strictly', () => {
    assert.equal(isThemePreference('light'), true)
    assert.equal(isThemePreference('dark'), true)
    assert.equal(isThemePreference('system'), true)
    assert.equal(isThemePreference('auto'), false)
    assert.equal(isThemePreference(''), false)
    assert.equal(isThemePreference(null), false)
  })

  it('resolves light, dark, and system themes accurately', () => {
    assert.equal(resolveTheme('light', true), 'light')
    assert.equal(resolveTheme('light', false), 'light')
    assert.equal(resolveTheme('dark', false), 'dark')
    assert.equal(resolveTheme('dark', true), 'dark')
    assert.equal(resolveTheme('system', true), 'dark')
    assert.equal(resolveTheme('system', false), 'light')
  })

  it('persists only the theme key and falls back to system on invalid or blocked storage', () => {
    const storage = createMemoryStorage()
    assert.equal(getStoredThemePreference(storage), 'system')

    assert.equal(persistThemePreference('dark', storage), true)
    assert.equal(getStoredThemePreference(storage), 'dark')
    assert.deepEqual(storage.dump(), { [THEME_STORAGE_KEY]: 'dark' })

    const invalidStorage = createMemoryStorage({ [THEME_STORAGE_KEY]: 'neon-purple' })
    assert.equal(getStoredThemePreference(invalidStorage), 'system')

    const throwingStorage: StorageLike = {
      getItem: () => {
        throw new Error('Blocked')
      },
      setItem: () => {
        throw new Error('QuotaExceeded')
      },
    }
    assert.equal(getStoredThemePreference(throwingStorage), 'system')
    assert.equal(persistThemePreference('light', throwingStorage), false)
  })

  it('applies dark class, data attributes, and colorScheme cleanly to the root element', () => {
    const root = createFakeRoot()

    applyResolvedTheme(root, 'dark', 'system')
    assert.equal(root.classes.has('dark'), true)
    assert.equal(root.dataset.theme, 'dark')
    assert.equal(root.dataset.themePreference, 'system')
    assert.equal(root.style.colorScheme, 'dark')

    applyResolvedTheme(root, 'light', 'light')
    assert.equal(root.classes.has('dark'), false)
    assert.equal(root.dataset.theme, 'light')
    assert.equal(root.dataset.themePreference, 'light')
    assert.equal(root.style.colorScheme, 'light')
  })

  it('includes pre-paint theme script, unified semantic tokens, reduced-motion, and custom favicon', () => {
    const html = readFileSync(INDEX_HTML_PATH, 'utf-8')
    assert.ok(html.includes("localStorage.getItem('briefready-theme')"))
    assert.ok(html.includes('prefers-color-scheme: dark'))
    assert.ok(html.includes('root.style.colorScheme'))

    const css = readFileSync(INDEX_CSS_PATH, 'utf-8')
    assert.ok(css.includes('@custom-variant dark'))
    assert.ok(css.includes("'Manrope Variable'"))
    assert.ok(css.includes("'Inter Variable'"))
    assert.ok(css.includes('--bg-canvas: #faf9fc'))
    assert.ok(css.includes('--accent: #21105d'))
    assert.ok(css.includes('--pink: #ef4c9b'))
    assert.ok(css.includes('--bg-canvas: #100d1b'))
    assert.ok(css.includes('--accent: #a995ff'))
    assert.ok(css.includes('--pink: #f17db7'))
    assert.ok(!css.includes('#173b35'), 'Forest green palette should be removed')
    assert.ok(!css.includes('#101e1b'), 'Forest ink palette should be removed')
    assert.ok(!css.includes('#c7d99a'), 'Citron palette should be removed')
    assert.ok(!css.includes('#e45d43'), 'Vermilion palette should be removed')
    assert.ok(css.includes('--status-error-text: var(--status-missing-text)'))
    assert.ok(css.includes('prefers-reduced-motion: reduce'))
    assert.ok(css.includes('outline: 2px solid var(--focus-ring)'))

    const favicon = readFileSync(FAVICON_PATH, 'utf-8')
    assert.ok(!favicon.includes('#863bff'), 'Default Vite favicon should be replaced')
    assert.ok(favicon.includes('prefers-color-scheme: dark'))
  })
})
