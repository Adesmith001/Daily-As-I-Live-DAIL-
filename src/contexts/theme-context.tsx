import {
  useCallback,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { useAuth } from '@/contexts/auth-context'
import {
  DEFAULT_THEME,
  isLightMonochromeTheme,
  isMonochromeTheme,
  LEGACY_MONOCHROME_THEME,
  MONOCHROME_DARK_THEME,
  MONOCHROME_LIGHT_THEME,
  normalizeTheme,
} from '@/lib/themes'
import { updateUserTheme } from '@/services/user-service'
import type { AppTheme } from '@/types/models'

interface ThemeContextValue {
  theme: AppTheme
  applyTheme: (theme: AppTheme) => Promise<void>
  savingTheme: boolean
}

const MONOCHROME_MODE_STORAGE_KEY = 'dail-monochrome-mode'

function getStoredMonochromeTheme(): AppTheme | null {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const mode = window.localStorage.getItem(MONOCHROME_MODE_STORAGE_KEY)
    if (mode === 'light') {
      return MONOCHROME_LIGHT_THEME
    }
    if (mode === 'dark') {
      return MONOCHROME_DARK_THEME
    }
  } catch {
    // Storage can be unavailable in private browsing; the theme still works.
  }

  return null
}

function storeMonochromeTheme(theme: AppTheme) {
  if (typeof window === 'undefined') {
    return
  }

  try {
    if (isMonochromeTheme(theme)) {
      window.localStorage.setItem(
        MONOCHROME_MODE_STORAGE_KEY,
        isLightMonochromeTheme(theme) ? 'light' : 'dark',
      )
    } else {
      window.localStorage.removeItem(MONOCHROME_MODE_STORAGE_KEY)
    }
  } catch {
    // Storage can be unavailable in private browsing; the theme still works.
  }
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()
  const [theme, setTheme] = useState<AppTheme>(DEFAULT_THEME)
  const [savingTheme, setSavingTheme] = useState(false)

  useEffect(() => {
    const profileTheme = profile?.theme

    if (profileTheme === undefined) {
      setTheme(getStoredMonochromeTheme() ?? DEFAULT_THEME)
      return
    }

    if (profileTheme === LEGACY_MONOCHROME_THEME) {
      setTheme(getStoredMonochromeTheme() ?? MONOCHROME_DARK_THEME)
      return
    }

    const nextTheme = normalizeTheme(profileTheme)
    setTheme(nextTheme)
    storeMonochromeTheme(nextTheme)
  }, [profile?.theme])

  useEffect(() => {
    const root = document.documentElement
    const isLight = isLightMonochromeTheme(theme)
    root.dataset.theme = theme
    root.dataset.mode = isLight ? 'light' : 'dark'
    root.style.colorScheme = isLight ? 'light' : 'dark'
  }, [theme])

  const applyTheme = useCallback(async (nextTheme: AppTheme) => {
    const previousTheme = theme
    const normalizedNextTheme = normalizeTheme(nextTheme)
    setTheme(normalizedNextTheme)
    storeMonochromeTheme(normalizedNextTheme)

    if (!user) {
      return
    }

    setSavingTheme(true)
    try {
      await updateUserTheme(user.uid, normalizedNextTheme)
    } catch (error) {
      setTheme(previousTheme)
      storeMonochromeTheme(previousTheme)
      throw error
    } finally {
      setSavingTheme(false)
    }
  }, [theme, user])

  const value = useMemo(
    () => ({
      theme,
      applyTheme,
      savingTheme,
    }),
    [applyTheme, savingTheme, theme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider')
  }

  return context
}
