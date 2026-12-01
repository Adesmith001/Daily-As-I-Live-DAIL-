import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'

import { EmptyState } from '@/components/common/empty-state'
import { PaginationControls } from '@/components/common/pagination-controls'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  formatFriendlyDay,
  getCurrentMonthKey,
  getCurrentWeekDays,
  getMonthKeyFromDateKey,
  getTodayKey,
  parseDateKey,
  shiftDateKey,
} from '@/lib/date'
import {
  countCompletionsInWeek,
  getCompletedDatesForGoal,
  getGoalProgressPercent,
  paginateItems,
} from '@/lib/monthly-goal-progress'
import {
  MONTHLY_GOAL_TEMPLATES,
  type MonthlyGoalTemplate,
} from '@/lib/monthly-goal-templates'
import { cn } from '@/lib/utils'
import type {
  MonthlyGoalBoard,
  MonthlyGoalDocument,
  MonthlyGoalLogDocument,
} from '@/types/models'

const GOALS_PER_PAGE = 8

export function MonthlyGoalBoardView({
  board,
  monthKey,
  goals,
  allGoals,
  logs,
  savingGoalIds,
  onToggleLog,
  onAddGoal,
  onEditGoal,
  onDeleteGoal,
  onImportTemplate,
  onCopyPreviousMonth,
}: {
  board: MonthlyGoalBoard
  monthKey: string
  goals: MonthlyGoalDocument[]
  allGoals: MonthlyGoalDocument[]
  logs: MonthlyGoalLogDocument[]
  savingGoalIds: string[]
  onToggleLog: (goal: MonthlyGoalDocument, entryDate: string, completed: boolean) => Promise<void>
  onAddGoal: () => void
  onEditGoal: (goal: MonthlyGoalDocument) => void
  onDeleteGoal: (goal: MonthlyGoalDocument) => Promise<void>
  onImportTemplate: (template: MonthlyGoalTemplate) => Promise<void>
  onCopyPreviousMonth: () => Promise<void>
}) {
  const today = getTodayKey()
  const isCurrentMonth = monthKey === getCurrentMonthKey()
  const defaultDate = isCurrentMonth ? today : `${monthKey}-01`

  const [selectedDate, setSelectedDate] = useState(defaultDate)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [showTemplates, setShowTemplates] = useState(false)

  // Keep selectedDate within the currently viewed month
  const activeDate =
    getMonthKeyFromDateKey(selectedDate) === monthKey ? selectedDate : defaultDate

  const weekDays = useMemo(
    () => getCurrentWeekDays(parseDateKey(activeDate)),
    [activeDate],
  )

  const categories = useMemo(() => {
    const seen = new Set<string>()
    for (const goal of goals) {
      seen.add(goal.category)
    }
    return ['all', ...Array.from(seen)]
  }, [goals])

  const filteredGoals = useMemo(() => {
    if (selectedCategory === 'all') {
      return goals
    }
    return goals.filter((goal) => goal.category === selectedCategory)
  }, [goals, selectedCategory])

  const paginated = useMemo(
    () => paginateItems(filteredGoals, page, GOALS_PER_PAGE),
    [filteredGoals, page],
  )

  const completedTodayCount = useMemo(() => {
    const completedIds = new Set(
      logs
        .filter((log) => log.entryDate === activeDate && log.completed)
        .map((log) => log.goalId),
    )
    return goals.filter((goal) => goal.isActive && completedIds.has(goal.id)).length
  }, [activeDate, goals, logs])

  const activeGoalCount = goals.filter((goal) => goal.isActive).length

  const hasPreviousMonthGoals = useMemo(() => {
    return allGoals.some(
      (goal) => goal.board === board && goal.monthKey !== monthKey,
    )
  }, [allGoals, board, monthKey])

  function handleShiftDay(delta: number) {
    const next = shiftDateKey(activeDate, delta)
    if (getMonthKeyFromDateKey(next) === monthKey) {
      setSelectedDate(next)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-border bg-card p-4">
        <div className="space-y-1">
          <p className="section-kicker">
            {board === 'tewa' ? "Teniola's daily check-in" : 'Daily check-in'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              disabled={activeDate === `${monthKey}-01`}
              size="icon"
              type="button"
              variant="outline"
              aria-label="Previous day"
              onClick={() => handleShiftDay(-1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="min-w-36 text-center text-sm font-semibold text-foreground">
              {formatFriendlyDay(activeDate)}
            </span>
            <Button
              disabled={getMonthKeyFromDateKey(shiftDateKey(activeDate, 1)) !== monthKey}
              size="icon"
              type="button"
              variant="outline"
              aria-label="Next day"
              onClick={() => handleShiftDay(1)}
            >
              <ChevronRight className="size-4" />
            </Button>
            {isCurrentMonth && activeDate !== today ? (
              <Button
                size="sm"
                type="button"
                variant="ghost"
                onClick={() => setSelectedDate(today)}
              >
                Jump to today
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            {completedTodayCount}/{activeGoalCount} done
          </Badge>
          <Button
            size="sm"
            type="button"
            variant="outline"
            onClick={() => setShowTemplates((current) => !current)}
          >
            <Sparkles className="size-4" />
            Templates
          </Button>
          <Button size="sm" type="button" onClick={onAddGoal}>
            <Plus className="size-4" />
            Add goal
          </Button>
        </div>
      </div>

      {showTemplates || goals.length === 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {MONTHLY_GOAL_TEMPLATES.filter((template) =>
            template.id === (board === 'tewa' ? 'teniola' : 'tolu'),
          ).map((template) => {
            const isRecommended =
              (board === 'tewa' && template.id === 'teniola') ||
              (board === 'personal' && template.id === 'tolu')

            return (
              <Card
                key={template.id}
                className={cn(isRecommended && 'ring-1 ring-primary/40')}
              >
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {template.name}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {template.subtitle}
                      </p>
                    </div>
                    <Badge variant={isRecommended ? 'default' : 'outline'}>
                      {template.items.length} goals
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {template.items.slice(0, 4).map((item) => (
                      <span
                        key={item.title}
                        className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[0.7rem] text-muted-foreground"
                      >
                        {item.title}
                      </span>
                    ))}
                    {template.items.length > 4 ? (
                      <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[0.7rem] text-muted-foreground">
                        +{template.items.length - 4} more
                      </span>
                    ) : null}
                  </div>
                  <Button
                    className="w-full"
                    size="sm"
                    type="button"
                    variant={isRecommended ? 'default' : 'outline'}
                    onClick={() => {
                      void onImportTemplate(template)
                      setShowTemplates(false)
                    }}
                  >
                    Load {template.personLabel} template
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : null}

      {goals.length === 0 ? (
        <EmptyState
          actionLabel="Add custom goal"
          description={
            board === 'tewa'
              ? "Load Teniola's December template above or add custom goals to start tracking Teniola's monthly goals daily."
              : 'Pick a starter template above or add your own monthly goals.'
          }
          title={
            board === 'tewa'
              ? "No goals on Teniola's board for this month yet"
              : 'No monthly goals for this month yet'
          }
          onAction={onAddGoal}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {categories.map((category) => (
                <button
                  key={category}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition',
                    selectedCategory === category
                      ? 'border-transparent bg-foreground text-background'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground',
                  )}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(category)
                    setPage(1)
                  }}
                >
                  {category === 'all' ? `All (${goals.length})` : category}
                </button>
              ))}
            </div>

            {hasPreviousMonthGoals ? (
              <Button
                size="sm"
                type="button"
                variant="ghost"
                onClick={() => void onCopyPreviousMonth()}
              >
                <Copy className="size-3.5" />
                Copy other month
              </Button>
            ) : null}
          </div>

          <div className="space-y-2.5">
            {paginated.items.map((goal) => {
              const completedDates = getCompletedDatesForGoal(goal.id, logs)
              const completedSet = new Set(completedDates)
              const isDoneForDate = completedSet.has(activeDate)
              const weeklyCount = countCompletionsInWeek(completedDates, activeDate)
              const monthlyCount = completedDates.length
              const progressPct = getGoalProgressPercent(monthlyCount, goal.targetCount)
              const isSaving = savingGoalIds.includes(goal.id)

              return (
                <Card
                  key={goal.id}
                  className={cn(
                    'transition',
                    !goal.isActive && 'opacity-65',
                    isDoneForDate && 'border-primary/40 bg-card',
                  )}
                >
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary" className="text-[0.68rem]">
                            {goal.category}
                          </Badge>
                          <Badge variant="outline" className="text-[0.68rem]">
                            {goal.targetLabel}
                          </Badge>
                          {!goal.isActive ? (
                            <Badge variant="outline" className="text-[0.68rem]">
                              paused
                            </Badge>
                          ) : null}
                        </div>
                        <h3 className="break-words text-[0.95rem] font-semibold leading-snug tracking-[-0.015em] text-foreground">
                          {goal.title}
                        </h3>
                      </div>

                      <button
                        className={cn(
                          'flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition',
                          isDoneForDate
                            ? 'tracker-action-active border-transparent'
                            : 'tracker-action-idle text-foreground hover:bg-muted',
                        )}
                        disabled={isSaving}
                        type="button"
                        onClick={() => void onToggleLog(goal, activeDate, !isDoneForDate)}
                      >
                        {isDoneForDate ? (
                          <CheckCircle2 className="size-4" />
                        ) : (
                          <Circle className="size-4" />
                        )}
                        {isDoneForDate ? 'Done' : 'Mark done'}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex min-w-[180px] flex-1 items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <span className="shrink-0 text-xs font-medium text-muted-foreground">
                          {monthlyCount}/{goal.targetCount} this month
                          {goal.cadence === 'weekly_5' ? ` (${weeklyCount}/5 wk)` : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <div className="mr-2 hidden items-center gap-1 sm:flex">
                          {weekDays.map((day) => {
                            const hit = completedSet.has(day.key)
                            return (
                              <span
                                key={day.key}
                                title={`${day.weekday} (${day.key})`}
                                className={cn(
                                  'flex size-5 items-center justify-center rounded-full text-[0.62rem] font-semibold',
                                  hit
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted text-muted-foreground',
                                )}
                              >
                                {day.weekday.slice(0, 1)}
                              </span>
                            )
                          })}
                        </div>

                        <Button
                          aria-label={`Edit ${goal.title}`}
                          size="icon"
                          type="button"
                          variant="ghost"
                          onClick={() => onEditGoal(goal)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          aria-label={`Delete ${goal.title}`}
                          size="icon"
                          type="button"
                          variant="ghost"
                          onClick={() => void onDeleteGoal(goal)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <PaginationControls
            itemLabel="goals"
            page={paginated.page}
            totalItems={paginated.totalItems}
            totalPages={paginated.totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  )
}
