import { describe, expect, it } from 'vitest'

import {
  getOtherMonochromeTheme,
  isLightMonochromeTheme,
  isMonochromeTheme,
  MONOCHROME_DARK_THEME,
  MONOCHROME_LIGHT_THEME,
  normalizeTheme,
  THEME_OPTIONS,
} from '@/lib/themes'

describe('black and white light and dark modes', () => {
  it('switches between light and dark monochrome themes', () => {
    expect(getOtherMonochromeTheme(MONOCHROME_DARK_THEME)).toBe(
      MONOCHROME_LIGHT_THEME,
    )
    expect(getOtherMonochromeTheme(MONOCHROME_LIGHT_THEME)).toBe(
      MONOCHROME_DARK_THEME,
    )
    expect(isLightMonochromeTheme(MONOCHROME_LIGHT_THEME)).toBe(true)
    expect(isLightMonochromeTheme(MONOCHROME_DARK_THEME)).toBe(false)
  })

  it('migrates the previous monochrome value to dark mode', () => {
    expect(normalizeTheme('Black & White')).toBe(MONOCHROME_DARK_THEME)
    expect(normalizeTheme(MONOCHROME_LIGHT_THEME)).toBe(MONOCHROME_LIGHT_THEME)
    expect(isMonochromeTheme('Black & White')).toBe(true)
    expect(isMonochromeTheme(MONOCHROME_LIGHT_THEME)).toBe(true)
    expect(isMonochromeTheme(MONOCHROME_DARK_THEME)).toBe(true)
    expect(isMonochromeTheme('Mist')).toBe(false)
  })

  it('offers both monochrome modes in the theme picker', () => {
    expect(THEME_OPTIONS.map((theme) => theme.name)).toEqual(
      expect.arrayContaining([MONOCHROME_LIGHT_THEME, MONOCHROME_DARK_THEME]),
    )
  })
})
