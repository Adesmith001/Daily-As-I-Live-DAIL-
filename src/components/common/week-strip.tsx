import { getCurrentWeekDays, getTodayKey } from '@/lib/date'
import { cn } from '@/lib/utils'

export function WeekStrip() {
  const today = getTodayKey()
  const days = getCurrentWeekDays()

  return (
    <div className="theme-week-strip">
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const isToday = day.key === today

          return (
            <div
              key={day.key}
              className={cn(
                'flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-center transition',
                isToday ? 'theme-week-active' : 'hover:bg-white/[0.04]',
              )}
            >
              <span
                className={cn(
                  'text-[0.6rem] font-semibold uppercase tracking-[0.14em]',
                  isToday ? 'text-primary-foreground/80' : 'text-muted-foreground',
                )}
              >
                {day.weekday.slice(0, 1)}
              </span>
              <span className="tabular-nums text-xs font-bold">{day.dayNumber}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
