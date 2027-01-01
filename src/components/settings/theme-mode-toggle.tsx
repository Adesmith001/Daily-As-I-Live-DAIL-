import { Moon, Sun } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { useTheme } from '@/contexts/theme-context'
import {
  getOtherMonochromeTheme,
  isLightMonochromeTheme,
} from '@/lib/themes'

export function ThemeModeToggle() {
  const { theme, applyTheme, savingTheme } = useTheme()
  const isLight = isLightMonochromeTheme(theme)
  const nextTheme = getOtherMonochromeTheme(theme)
  const label = isLight ? 'Switch to dark mode' : 'Switch to light mode'

  async function handleToggle() {
    try {
      await applyTheme(nextTheme)
    } catch (error) {
      console.error('Could not save light or dark mode', error)
      toast.error('Could not save your light or dark mode.')
    }
  }

  return (
    <Button
      aria-label={label}
      disabled={savingTheme}
      size="icon"
      title={`Black & White: ${label}`}
      type="button"
      variant="outline"
      onClick={() => void handleToggle()}
    >
      {isLight ? (
        <Moon aria-hidden="true" className="size-4" />
      ) : (
        <Sun aria-hidden="true" className="size-4" />
      )}
    </Button>
  )
}
