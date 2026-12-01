import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  formatMonthLabel,
  getCurrentMonthKey,
  getMonthCalendarCells,
  getTodayKey,
  shiftMonthKey,
} from '@/lib/date'
import { cn } from '@/lib/utils'
import type { DailySummary } from '@/types/models'

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function getIntensityClass(score: number | null, monthlyHits: number) {
  if (score !== null) {
    if (score >= 8) {
      return 'bg-primary text-primary-foreground border-primary'
    }
    if (score >= 5) {
      return 'bg-primary/25 text-foreground border-primary/35'
    }
    return 'bg-primary/12 text-foreground border-primary/20'
  }

  if (monthlyHits > 0) {
    return 'bg-accent text-accent-foreground border-primary/25'
  }

  return 'bg-card text-foreground border-border hover:bg-muted/60'
}

export function HistoryCalendarChart({
  monthKey,
  selectedDate,
  summariesByDate,
  monthlyGoalCountsByDate,
  onChangeMonth,
  onSelectDate,
}: {
  monthKey: string
  selectedDate: string
  summariesByDate: Map<string, DailySummary>
  monthlyGoalCountsByDate: Map<string, number>
  onChangeMonth: (nextMonthKey: string) => void
  onSelectDate: (dateKey: string) => void
}) {
  const today = getTodayKey()
  const currentMonthKey = getCurrentMonthKey()
  const cells = getMonthCalendarCells(monthKey)

  return (
    <section className="section-block space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="section-kicker">Calendar chart</p>
          <h3 className="mt-1 text-2xl">{formatMonthLabel(monthKey)}</h3>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            aria-label="Previous month"
            size="icon"
            type="button"
            variant="outline"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          {monthKey !== currentMonthKey ? (
            <Button
              size="sm"
              type="button"
              variant="ghost"
              onClick={() => {
                onChangeMonth(currentMonthKey)
                onSelectDate(today)
              }}
            >
              Today
            </Button>
          ) : null}
          <Button
            aria-label="Next month"
            size="icon"
            type="button"
            variant="outline"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAY_HEADERS.map((day) => (
          <div
            key={day}
            className="py-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
          >
            {day}
          </div>
        ))}

        {cells.map((cell, index) => {
          if (!cell.dateKey || cell.dayNumber === null) {
            return <div key={`empty-${index}`} className="aspect-square rounded-xl" />
          }

          const summary = summariesByDate.get(cell.dateKey)
          const monthlyHits = monthlyGoalCountsByDate.get(cell.dateKey) ?? 0
          const score = summary?.score ?? null
          const isSelected = cell.dateKey === selectedDate
          const isToday = cell.dateKey === today
          const hasAnyActivity = score !== null || monthlyHits > 0

          return (
            <button
              key={cell.dateKey}
              type="button"
              aria-label={`Inspect ${cell.dateKey}`}
              className={cn(
                'relative flex aspect-square flex-col items-center justify-between rounded-xl border p-1.5 text-left transition sm:p-2',
                getIntensityClass(score, monthlyHits),
                isSelected && 'ring-2 ring-foreground ring-offset-2 ring-offset-background',
              )}
              onClick={() => onSelectDate(cell.dateKey!)}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-xs font-semibold leading-none">
                  {cell.dayNumber}
                </span>
                {isToday ? (
                  <span
                    title="Today"
                    className={cn(
                      'size-1.5 rounded-full',
                      score !== null && score >= 8
                        ? 'bg-primary-foreground'
                        : 'bg-foreground',
                    )}
                  />
                ) : null}
              </div>

              <div className="w-full text-center">
                {score !== null ? (
                  <span className="block text-[0.68rem] font-bold leading-none">
                    {score}
                  </span>
                ) : monthlyHits > 0 ? (
                  <span className="block text-[0.65rem] font-semibold leading-none">
                    {monthlyHits}g
                  </span>
                ) : (
                  <span className="block text-[0.65rem] opacity-40">-</span>
                )}
              </div>

              <div className="h-1 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                {hasAnyActivity ? (
                  <div
                    className={cn(
                      'h-full rounded-full',
                      score !== null && score >= 8
                        ? 'bg-primary-foreground/85'
                        : 'bg-primary',
                    )}
                    style={{
                      width: `${score !== null ? Math.round((score / 10) * 100) : 60}%`,
                    }}
                  />
                ) : null}
              </div>
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <span>Tap any day on the calendar to view its history.</span>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-sm border border-border bg-card" />
            None
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-sm bg-primary/25" />
            5-7.9
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="size-2.5 rounded-sm bg-primary" />
            8-10
          </span>
        </div>
      </div>
    </section>
  )
}
