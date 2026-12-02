import { useEffect, useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'maker-space-theme'

const listeners = new Set<() => void>()
let currentTheme: Theme | null = null

function getSystemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function getInitialTheme(): Theme {
  const stored = window.localStorage.getItem(STORAGE_KEY)

  if (stored === 'light' || stored === 'dark') {
    return stored
  }

  return getSystemTheme()
}

function getThemeSnapshot(): Theme {
  currentTheme ??= getInitialTheme()
  return currentTheme
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function applyTheme(next: Theme) {
  currentTheme = next

  const root = document.documentElement
  const isDark = next === 'dark'

  root.classList.toggle('dark', isDark)
  root.style.colorScheme = next
  window.localStorage.setItem(STORAGE_KEY, next)

  const themeColor = isDark ? '#1c1c1c' : '#fafafa'
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', themeColor)

  listeners.forEach((listener) => listener())
}

export function setTheme(theme: Theme) {
  applyTheme(theme)
}

export function useTheme() {
  const theme = useSyncExternalStore<Theme>(
    subscribe,
    getThemeSnapshot,
    () => 'light',
  )

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  return {
    theme,
    setTheme,
    toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark'),
  }
}
