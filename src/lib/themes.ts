import type { AppTheme, ColorMode } from '@/types/models'

export const DEFAULT_THEME: AppTheme = 'Mist'
export const MONOCHROME_LIGHT_THEME: AppTheme = 'Black & White Light'
export const MONOCHROME_DARK_THEME: AppTheme = 'Black & White Dark'
export const LEGACY_MONOCHROME_THEME: AppTheme = 'Black & White'

export function isLightMonochromeTheme(theme: AppTheme) {
  return theme === MONOCHROME_LIGHT_THEME
}

export function isMonochromeTheme(theme: AppTheme) {
  return (
    theme === LEGACY_MONOCHROME_THEME ||
    theme === MONOCHROME_LIGHT_THEME ||
    theme === MONOCHROME_DARK_THEME
  )
}

/** Keep one monochrome accent; light/dark is a separate preference. */
export function normalizeTheme(theme: AppTheme): AppTheme {
  return isMonochromeTheme(theme) ? LEGACY_MONOCHROME_THEME : theme
}

export function getOtherColorMode(mode: ColorMode): ColorMode {
  return mode === 'light' ? 'dark' : 'light'
}

/** @deprecated Use getOtherColorMode for the shared light/dark preference. */
export function getOtherMonochromeTheme(theme: AppTheme): AppTheme {
  return isLightMonochromeTheme(theme)
    ? MONOCHROME_DARK_THEME
    : MONOCHROME_LIGHT_THEME
}

export const THEME_OPTIONS: Array<{
  name: AppTheme
  description: string
  preview: {
    background: string
    primary: string
    accent: string
    border: string
  }
}> = [
  {
    name: 'Mist',
    description: 'Apple Fitness carbon dark with signature coral-red ring accent.',
    preview: {
      background: '240 10% 6%',
      primary: '344 96% 54%',
      accent: '79 100% 48%',
      border: '240 5% 20%',
    },
  },
  {
    name: 'Sage',
    description: 'Deep forest charcoal with vibrant emerald ring energy.',
    preview: {
      background: '150 14% 7%',
      primary: '142 76% 48%',
      accent: '79 100% 48%',
      border: '150 8% 20%',
    },
  },
  {
    name: 'Sky',
    description: 'Midnight navy dark with electric cyan highlights.',
    preview: {
      background: '218 22% 7%',
      primary: '195 100% 50%',
      accent: '79 100% 48%',
      border: '218 14% 20%',
    },
  },
  {
    name: 'Peach',
    description: 'Warm espresso dark with vivid tangerine energy.',
    preview: {
      background: '18 16% 7%',
      primary: '24 95% 58%',
      accent: '344 96% 54%',
      border: '18 10% 20%',
    },
  },
  {
    name: 'Lilac',
    description: 'Obsidian plum with luminous ultraviolet accents.',
    preview: {
      background: '264 16% 7%',
      primary: '270 90% 66%',
      accent: '190 100% 50%',
      border: '264 10% 20%',
    },
  },
  {
    name: 'Rose',
    description: 'Deep velvet dark with vivid magenta-pink highlights.',
    preview: {
      background: '332 18% 7%',
      primary: '330 92% 62%',
      accent: '24 95% 60%',
      border: '332 11% 21%',
    },
  },
  {
    name: 'Sand',
    description: 'Warm graphite with crisp gold-amber highlights.',
    preview: {
      background: '36 10% 7%',
      primary: '44 94% 56%',
      accent: '79 100% 48%',
      border: '36 7% 20%',
    },
  },
  {
    name: 'Slate',
    description: 'Pure OLED black with volt-lime Apple Fitness accent.',
    preview: {
      background: '0 0% 3%',
      primary: '79 100% 48%',
      accent: '190 100% 50%',
      border: '240 4% 19%',
    },
  },
  {
    name: 'Black & White',
    description: 'Monochrome accent. Use the header icon to switch light and dark modes.',
    preview: {
      background: '0 0% 3%',
      primary: '0 0% 100%',
      accent: '0 0% 65%',
      border: '0 0% 20%',
    },
  },
]
