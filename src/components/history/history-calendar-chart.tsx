import { ChevronLeft, ChevronRight } from 'lucide-react'

import { MiniActivityRing } from '@/components/common/activity-rings'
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

const WEEKDAY_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']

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
          <p className="section-kicker">Activity calendar</p>
          <h3 className="mt-1 text-xl font-bold tracking-[-0.02em]">
            {formatMonthLabel(monthKey)}
          </h3>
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
        {WEEKDAY_HEADERS.map((day, idx) => (
          <div
            key={`${day}-${idx}`}
            className="py-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
          >
            {day}
          </div>
        ))}

        {cells.map((cell, index) => {
          if (!cell.dateKey || cell.dayNumber === null) {
            return <div key={`empty-${index}`} className="aspect-square rounded-2xl" />
          }

          const summary = summariesByDate.get(cell.dateKey)
          const monthlyHits = monthlyGoalCountsByDate.get(cell.dateKey) ?? 0
          const score = summary?.score ?? null
          const isSelected = cell.dateKey === selectedDate
          const isToday = cell.dateKey === today
          const outerProgress = score !== null ? score / 10 : 0
          const innerProgress = monthlyHits > 0 ? Math.min(1, monthlyHits / 5) : 0

          return (
            <button
              key={cell.dateKey}
              type="button"
              aria-label={`Inspect ${cell.dateKey}`}
              className={cn(
                'flex aspect-square flex-col items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.03] p-1.5 transition hover:border-white/[0.14] hover:bg-white/[0.07] active:scale-95 sm:p-2',
                isToday && 'border-primary/40 bg-primary/10',
                isSelected && 'border-primary bg-white/[0.1] ring-2 ring-primary/60',
              )}
              onClick={() => onSelectDate(cell.dateKey!)}
            >
              <div className="flex w-full items-center justify-between">
                <span
                  className={cn(
                    'tabular-nums text-[0.7rem] font-bold leading-none',
                    isToday ? 'text-primary' : 'text-foreground/90',
                  )}
                >
                  {cell.dayNumber}
                </span>
                {score !== null ? (
                  <span className="tabular-nums hidden text-[0.6rem] font-semibold text-muted-foreground sm:inline">
                    {score}
                  </span>
                ) : null}
              </div>

              <MiniActivityRing
                innerProgress={innerProgress}
                outerProgress={outerProgress}
                size={26}
              />

              <span className="tabular-nums text-[0.58rem] font-medium leading-none text-muted-foreground">
                {score !== null
                  ? `${score}/10`
                  : monthlyHits > 0
                    ? `${monthlyHits} goal${monthlyHits === 1 ? '' : 's'}`
                    : '—'}
              </span>
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3 text-xs text-muted-foreground">
        <span>Tap any ring to inspect that day&apos;s activity.</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: 'hsl(var(--ring-move))' }}
            />
            Daily score
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: 'hsl(var(--ring-goals))' }}
            />
            Monthly goals
          </span>
        </div>
      </div>
    </section>
  )
}
