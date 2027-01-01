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
  getOtherColorMode,
  MONOCHROME_DARK_THEME,
  MONOCHROME_LIGHT_THEME,
  normalizeTheme,
} from '@/lib/themes'
import { updateUserTheme } from '@/services/user-service'
import type { AppTheme, ColorMode } from '@/types/models'

interface ThemeContextValue {
  theme: AppTheme
  mode: ColorMode
  applyTheme: (theme: AppTheme) => Promise<void>
  toggleMode: () => void
  savingTheme: boolean
}

const MODE_STORAGE_KEY = 'dail-color-mode'
const LEGACY_MODE_STORAGE_KEY = 'dail-monochrome-mode'

function getStoredMode(): ColorMode | null {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    const mode = window.localStorage.getItem(MODE_STORAGE_KEY)
    if (mode === 'light' || mode === 'dark') {
      return mode
    }

    const legacyMode = window.localStorage.getItem(LEGACY_MODE_STORAGE_KEY)
    return legacyMode === 'light' || legacyMode === 'dark' ? legacyMode : null
  } catch {
    // Storage can be unavailable in private browsing; the theme still works.
    return null
  }
}

function storeMode(mode: ColorMode) {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(MODE_STORAGE_KEY, mode)
    window.localStorage.removeItem(LEGACY_MODE_STORAGE_KEY)
  } catch {
    // Storage can be unavailable in private browsing; the theme still works.
  }
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()
  const [theme, setTheme] = useState<AppTheme>(DEFAULT_THEME)
  const [mode, setMode] = useState<ColorMode>(() => getStoredMode() ?? 'dark')
  const [savingTheme, setSavingTheme] = useState(false)

  useEffect(() => {
    const profileTheme = profile?.theme
    const storedMode = getStoredMode()
    const nextTheme =
      profileTheme === undefined ? DEFAULT_THEME : normalizeTheme(profileTheme)
    const fallbackMode =
      profileTheme === MONOCHROME_LIGHT_THEME ? 'light' : 'dark'

    setTheme(nextTheme)
    setMode(storedMode ?? fallbackMode)
  }, [profile?.theme])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.mode = mode
    root.style.colorScheme = mode
  }, [mode, theme])

  const applyTheme = useCallback(async (nextTheme: AppTheme) => {
    const previousTheme = theme
    const previousMode = mode
    const normalizedNextTheme = normalizeTheme(nextTheme)
    const nextMode: ColorMode =
      nextTheme === MONOCHROME_LIGHT_THEME
        ? 'light'
        : nextTheme === MONOCHROME_DARK_THEME
          ? 'dark'
          : mode

    setTheme(normalizedNextTheme)
    setMode(nextMode)
    storeMode(nextMode)

    if (!user) {
      return
    }

    setSavingTheme(true)
    try {
      await updateUserTheme(user.uid, nextTheme, nextMode)
    } catch (error) {
      setTheme(previousTheme)
      setMode(previousMode)
      storeMode(previousMode)
      throw error
    } finally {
      setSavingTheme(false)
    }
  }, [mode, theme, user])

  const toggleMode = useCallback(() => {
    const nextMode = getOtherColorMode(mode)
    setMode(nextMode)
    storeMode(nextMode)
  }, [mode])

  const value = useMemo(
    () => ({
      theme,
      mode,
      applyTheme,
      toggleMode,
      savingTheme,
    }),
    [applyTheme, mode, savingTheme, theme, toggleMode],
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
