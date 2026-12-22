import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const ThemeContext = createContext(null)

const THEMES = ['light', 'dark', 'system']
const CONTRASTS = ['normal', 'high']
const THEME_KEY = 'sciencelab:theme'
const CONTRAST_KEY = 'sciencelab:contrast'
const DARK_QUERY = '(prefers-color-scheme: dark)'

// localStorage throws in some privacy modes / sandboxed iframes
const readStorage = (key, allowed, fallback) => {
  try {
    const value = localStorage.getItem(key)
    return allowed.includes(value) ? value : fallback
  } catch {
    return fallback
  }
}

const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* storage unavailable: preference just won't persist */
  }
}

const systemPrefersDark = () =>
  typeof window !== 'undefined' && window.matchMedia?.(DARK_QUERY).matches

export const useTheme = () => {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

export const ThemeProvider = ({ children }) => {
  // Lazy initialisers read storage synchronously so there is no flash of the wrong theme
  const [theme, setThemeState] = useState(() => readStorage(THEME_KEY, THEMES, 'system'))
  const [contrast, setContrast] = useState(() => readStorage(CONTRAST_KEY, CONTRASTS, 'normal'))
  const [systemDark, setSystemDark] = useState(systemPrefersDark)

  // Track OS theme changes so `effectiveTheme` stays correct for consumers
  useEffect(() => {
    const mq = window.matchMedia?.(DARK_QUERY)
    if (!mq) return
    const onChange = (e) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const effectiveTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-theme', effectiveTheme)
    root.setAttribute('data-contrast', contrast)
    root.style.colorScheme = effectiveTheme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', effectiveTheme === 'dark' ? '#081113' : '#f8fafc')
  }, [effectiveTheme, contrast])

  const setTheme = useCallback((next) => {
    if (!THEMES.includes(next)) return
    setThemeState(next)
    writeStorage(THEME_KEY, next)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length]
      writeStorage(THEME_KEY, next)
      return next
    })
  }, [])

  const toggleContrast = useCallback(() => {
    setContrast((current) => {
      const next = current === 'normal' ? 'high' : 'normal'
      writeStorage(CONTRAST_KEY, next)
      return next
    })
  }, [])

  // Alt+T cycles the theme from anywhere
  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyT' || e.key.toLowerCase() === 't')) {
        e.preventDefault()
        toggleTheme()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [toggleTheme])

  const value = useMemo(
    () => ({ theme, contrast, effectiveTheme, setTheme, toggleTheme, toggleContrast }),
    [theme, contrast, effectiveTheme, setTheme, toggleTheme, toggleContrast]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
