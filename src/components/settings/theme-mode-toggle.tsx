import { Moon, Sun } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useTheme } from '@/contexts/theme-context'

export function ThemeModeToggle() {
  const { mode, toggleMode, savingTheme } = useTheme()
  const isLight = mode === 'light'
  const label = isLight ? 'Switch to dark mode' : 'Switch to light mode'

  return (
    <Button
      aria-label={label}
      disabled={savingTheme}
      size="icon"
      title={label}
      type="button"
      variant="outline"
      onClick={toggleMode}
    >
      {isLight ? (
        <Moon aria-hidden="true" className="size-4" />
      ) : (
        <Sun aria-hidden="true" className="size-4" />
      )}
    </Button>
  )
}
