import { describe, expect, it } from 'vitest'

import {
  getOtherColorMode,
  isMonochromeTheme,
  LEGACY_MONOCHROME_THEME,
  MONOCHROME_DARK_THEME,
  MONOCHROME_LIGHT_THEME,
  normalizeTheme,
  THEME_OPTIONS,
} from '@/lib/themes'

describe('accent themes and page-wide color modes', () => {
  it('switches light and dark modes independently', () => {
    expect(getOtherColorMode('dark')).toBe('light')
    expect(getOtherColorMode('light')).toBe('dark')
  })

  it('normalizes legacy monochrome values to one retained accent', () => {
    expect(normalizeTheme('Black & White')).toBe(LEGACY_MONOCHROME_THEME)
    expect(normalizeTheme(MONOCHROME_LIGHT_THEME)).toBe(LEGACY_MONOCHROME_THEME)
    expect(normalizeTheme(MONOCHROME_DARK_THEME)).toBe(LEGACY_MONOCHROME_THEME)
    expect(isMonochromeTheme('Black & White')).toBe(true)
    expect(isMonochromeTheme(MONOCHROME_LIGHT_THEME)).toBe(true)
    expect(isMonochromeTheme(MONOCHROME_DARK_THEME)).toBe(true)
    expect(isMonochromeTheme('Mist')).toBe(false)
    expect(normalizeTheme('Mist')).toBe('Mist')
  })

  it('offers one monochrome accent and preserves all other accents', () => {
    expect(THEME_OPTIONS.map((theme) => theme.name)).toContain(
      LEGACY_MONOCHROME_THEME,
    )
    expect(THEME_OPTIONS.map((theme) => theme.name)).not.toContain(
      MONOCHROME_LIGHT_THEME,
    )
    expect(THEME_OPTIONS.map((theme) => theme.name)).not.toContain(
      MONOCHROME_DARK_THEME,
    )
    expect(THEME_OPTIONS.map((theme) => theme.name)).toEqual(
      expect.arrayContaining(['Mist', 'Sage', 'Sky', 'Peach', 'Lilac', 'Rose', 'Sand', 'Slate']),
    )
  })
})
