import { useMemo, useState } from 'react'
import { CheckCircle2, Circle, Users } from 'lucide-react'

import { ActivityRings } from '@/components/common/activity-rings'
import { EmptyState } from '@/components/common/empty-state'
import { PaginationControls } from '@/components/common/pagination-controls'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { getCurrentWeekDays, getTodayKey } from '@/lib/date'
import {
  countCompletionsInWeek,
  getGoalProgressPercent,
  paginateItems,
} from '@/lib/monthly-goal-progress'
import { cn } from '@/lib/utils'
import type { MonthlyAccountabilityPublicDocument } from '@/types/models'

const BOARDS_PER_PAGE = 4
const GOALS_PREVIEW_PER_CARD = 6

export function AccountabilityView({
  boards,
  currentUserId,
}: {
  boards: MonthlyAccountabilityPublicDocument[]
  currentUserId?: string
}) {
  const [page, setPage] = useState(1)
  const [goalPagesByBoardId, setGoalPagesByBoardId] = useState<Record<string, number>>({})
  const today = getTodayKey()
  const weekDays = useMemo(() => getCurrentWeekDays(), [])

  const paginatedBoards = useMemo(
    () => paginateItems(boards, page, BOARDS_PER_PAGE),
    [boards, page],
  )

  if (boards.length === 0) {
    return (
      <EmptyState
        description="Once you or your accountability partner start checking off monthly goals, live progress for today and the whole month appears here."
        title="No accountability boards synced yet"
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-border bg-card p-4">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-muted text-foreground">
            <Users className="size-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-foreground">
              Shared Accountability
            </p>
            <p className="text-xs text-muted-foreground">
              Check what each person has completed today and across the month.
            </p>
          </div>
        </div>
        <Badge variant="outline">{boards.length} active board{boards.length === 1 ? '' : 's'}</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {paginatedBoards.items.map((board) => {
          const isSelf = board.userId === currentUserId && board.board === 'personal'
          const completedToday = board.goals.filter((goal) =>
            goal.completedDates.includes(today),
          ).length
          const goalPage = goalPagesByBoardId[board.id] ?? 1
          const paginatedGoals = paginateItems(
            board.goals,
            goalPage,
            GOALS_PREVIEW_PER_CARD,
          )

          return (
            <Card
              key={board.id}
              className={cn(isSelf && 'ring-1 ring-primary/40')}
            >
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-semibold text-foreground">
                        {board.displayName}
                      </h3>
                      {isSelf ? <Badge variant="secondary">You</Badge> : null}
                      {board.board === 'tewa' ? (
                        <Badge variant="outline">Tewa board</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {board.totalCompletionsThisMonth} check-ins this month
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <ActivityRings
                      gap={2}
                      rings={[
                        {
                          id: 'today',
                          progress:
                            board.totalGoals > 0 ? completedToday / board.totalGoals : 0,
                          color:
                            board.board === 'tewa'
                              ? 'hsl(var(--ring-tewa))'
                              : 'hsl(var(--ring-goals))',
                        },
                      ]}
                      size={44}
                      strokeWidth={5}
                    />
                    <div className="text-right">
                      <p className="tabular-nums text-lg font-bold text-foreground">
                        {completedToday}/{board.totalGoals}
                      </p>
                      <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Today
                      </p>
                    </div>
                  </div>
                </div>

                {board.goals.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No active goals on this board yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {paginatedGoals.items.map((goal) => {
                      const doneToday = goal.completedDates.includes(today)
                      const weeklyHits = countCompletionsInWeek(goal.completedDates, today)
                      const monthlyPct = getGoalProgressPercent(
                        goal.completedDates.length,
                        goal.targetCount,
                      )
                      const dateSet = new Set(goal.completedDates)

                      return (
                        <div
                          key={goal.goalId}
                          className="rounded-2xl border border-border bg-muted/35 p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-foreground">
                                {goal.title}
                              </p>
                              <p className="text-[0.7rem] text-muted-foreground">
                                {goal.category} • {goal.completedDates.length}/{goal.targetCount} ({monthlyPct}%)
                                {goal.cadence === 'weekly_5' ? ` • ${weeklyHits}/5 wk` : ''}
                              </p>
                            </div>
                            <span
                              className={cn(
                                'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[0.68rem] font-semibold',
                                doneToday
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-card text-muted-foreground border border-border',
                              )}
                            >
                              {doneToday ? (
                                <>
                                  <CheckCircle2 className="size-3" />
                                  Today
                                </>
                              ) : (
                                <>
                                  <Circle className="size-3" />
                                  Pending
                                </>
                              )}
                            </span>
                          </div>

                          <div className="mt-2 flex items-center gap-1">
                            {weekDays.map((day) => {
                              const hit = dateSet.has(day.key)
                              return (
                                <span
                                  key={day.key}
                                  title={`${day.weekday} (${day.key})`}
                                  className={cn(
                                    'flex size-5 items-center justify-center rounded-full text-[0.6rem] font-semibold',
                                    hit
                                      ? 'bg-primary text-primary-foreground'
                                      : 'bg-card text-muted-foreground border border-border',
                                  )}
                                >
                                  {day.weekday.slice(0, 1)}
                                </span>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}

                    <PaginationControls
                      itemLabel="goals"
                      page={paginatedGoals.page}
                      totalItems={paginatedGoals.totalItems}
                      totalPages={paginatedGoals.totalPages}
                      onPageChange={(next) =>
                        setGoalPagesByBoardId((current) => ({
                          ...current,
                          [board.id]: next,
                        }))
                      }
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      <PaginationControls
        itemLabel="boards"
        page={paginatedBoards.page}
        totalItems={paginatedBoards.totalItems}
        totalPages={paginatedBoards.totalPages}
        onPageChange={setPage}
      />
    </div>
  )
}
