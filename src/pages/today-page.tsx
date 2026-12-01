import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'

import { ActivityRings } from '@/components/common/activity-rings'
import { EmptyState } from '@/components/common/empty-state'
import { LoadingScreen } from '@/components/common/loading-screen'
import { MetricCard } from '@/components/common/metric-card'
import { PaginationControls } from '@/components/common/pagination-controls'
import { DailyTrackerCard } from '@/components/today/daily-tracker-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'
import { formatFriendlyDay, getCurrentMonthKey, getTodayKey } from '@/lib/date'
import { paginateItems } from '@/lib/monthly-goal-progress'
import {
  buildDailySummaries,
  buildWeeklySummary,
  calculateCurrentStreak,
  calculateDailyScore,
} from '@/lib/score'
import {
  clearDailyEntry,
  subscribeToEntriesByDate,
  subscribeToHistoryEntries,
  upsertDailyEntry,
} from '@/services/daily-entry-service'
import {
  setMonthlyGoalLog,
  subscribeToMonthlyGoalLogs,
  subscribeToMonthlyGoals,
  syncMonthlyAccountabilityPublic,
} from '@/services/monthly-goal-service'
import { subscribeToTrackers } from '@/services/tracker-service'
import { cn } from '@/lib/utils'
import type {
  DailyEntryDocument,
  MonthlyGoalBoard,
  MonthlyGoalDocument,
  MonthlyGoalLogDocument,
  TrackerDocument,
} from '@/types/models'

const DAILY_GOALS_PER_PAGE = 8
const MONTHLY_GOALS_PER_PAGE = 6

export function TodayPage() {
  const { user, profile } = useAuth()
  const [trackers, setTrackers] = useState<TrackerDocument[]>([])
  const [entries, setEntries] = useState<DailyEntryDocument[]>([])
  const [historyEntries, setHistoryEntries] = useState<DailyEntryDocument[]>([])
  const [monthlyGoals, setMonthlyGoals] = useState<MonthlyGoalDocument[]>([])
  const [monthlyLogs, setMonthlyLogs] = useState<MonthlyGoalLogDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [savingTrackerIds, setSavingTrackerIds] = useState<string[]>([])
  const [savingGoalIds, setSavingGoalIds] = useState<string[]>([])
  const [trackerPage, setTrackerPage] = useState(1)
  const [monthlyPage, setMonthlyPage] = useState(1)
  const [goalBoardFilter, setGoalBoardFilter] = useState<MonthlyGoalBoard>('personal')

  const today = getTodayKey()
  const currentMonthKey = getCurrentMonthKey()

  useEffect(() => {
    if (!user) {
      return
    }

    const unsubscribeTrackers = subscribeToTrackers(user.uid, (nextTrackers) => {
      setTrackers(nextTrackers)
      setLoading(false)
    })
    const unsubscribeEntries = subscribeToEntriesByDate(user.uid, today, setEntries)
    const unsubscribeHistory = subscribeToHistoryEntries(user.uid, setHistoryEntries)
    const unsubscribeGoals = subscribeToMonthlyGoals(user.uid, setMonthlyGoals)
    const unsubscribeGoalLogs = subscribeToMonthlyGoalLogs(user.uid, setMonthlyLogs)

    return () => {
      unsubscribeTrackers()
      unsubscribeEntries()
      unsubscribeHistory()
      unsubscribeGoals()
      unsubscribeGoalLogs()
    }
  }, [today, user])

  const activeTrackers = useMemo(
    () => trackers.filter((tracker) => tracker.isActive),
    [trackers],
  )
  const paginatedTrackers = useMemo(
    () => paginateItems(activeTrackers, trackerPage, DAILY_GOALS_PER_PAGE),
    [activeTrackers, trackerPage],
  )

  const entriesByTrackerId = useMemo(
    () => new Map(entries.map((entry) => [entry.trackerId, entry])),
    [entries],
  )
  const dailyScore = calculateDailyScore(entries)
  const summaries = buildDailySummaries(historyEntries, trackers)
  const weeklySummary = buildWeeklySummary(summaries)
  const streak = calculateCurrentStreak(summaries)

  const todayCompletedGoalIds = useMemo(
    () =>
      new Set(
        monthlyLogs
          .filter((log) => log.entryDate === today && log.completed)
          .map((log) => log.goalId),
      ),
    [monthlyLogs, today],
  )

  const personalMonthGoals = useMemo(
    () =>
      monthlyGoals.filter(
        (goal) =>
          goal.isActive &&
          goal.monthKey === currentMonthKey &&
          goal.board === 'personal',
      ),
    [currentMonthKey, monthlyGoals],
  )
  const tewaMonthGoals = useMemo(
    () =>
      monthlyGoals.filter(
        (goal) =>
          goal.isActive &&
          goal.monthKey === currentMonthKey &&
          goal.board === 'tewa',
      ),
    [currentMonthKey, monthlyGoals],
  )

  const personalDoneToday = personalMonthGoals.filter((goal) =>
    todayCompletedGoalIds.has(goal.id),
  ).length
  const tewaDoneToday = tewaMonthGoals.filter((goal) =>
    todayCompletedGoalIds.has(goal.id),
  ).length

  const activeMonthlyGoals =
    goalBoardFilter === 'personal' ? personalMonthGoals : tewaMonthGoals

  const paginatedMonthlyGoals = useMemo(
    () => paginateItems(activeMonthlyGoals, monthlyPage, MONTHLY_GOALS_PER_PAGE),
    [activeMonthlyGoals, monthlyPage],
  )

  const ringData = [
    {
      id: 'daily-score',
      progress: dailyScore !== null ? dailyScore / 10 : 0,
      color: 'hsl(var(--ring-move))',
    },
    {
      id: 'my-goals',
      progress:
        personalMonthGoals.length > 0
          ? personalDoneToday / personalMonthGoals.length
          : 0,
      color: 'hsl(var(--ring-goals))',
    },
    {
      id: 'tewa-goals',
      progress:
        tewaMonthGoals.length > 0 ? tewaDoneToday / tewaMonthGoals.length : 0,
      color: 'hsl(var(--ring-tewa))',
    },
  ]

  async function handleSave(tracker: TrackerDocument, value: boolean | number) {
    if (!user) {
      return
    }

    setSavingTrackerIds((current) => [...current, tracker.id])
    try {
      await upsertDailyEntry({
        userId: user.uid,
        tracker,
        entryDate: today,
        value,
        existingEntry: entriesByTrackerId.get(tracker.id),
      })
    } catch (error) {
      console.error('Could not save daily entry', error)
      toast.error('Could not save that daily entry.')
    } finally {
      setSavingTrackerIds((current) => current.filter((item) => item !== tracker.id))
    }
  }

  async function handleClear(tracker: TrackerDocument) {
    if (!user) {
      return
    }

    setSavingTrackerIds((current) => [...current, tracker.id])
    try {
      await clearDailyEntry(user.uid, tracker.id, today)
    } catch (error) {
      console.error('Could not clear daily entry', error)
      toast.error('Could not clear that daily entry.')
    } finally {
      setSavingTrackerIds((current) => current.filter((item) => item !== tracker.id))
    }
  }

  async function handleToggleMonthlyGoal(goal: MonthlyGoalDocument, completed: boolean) {
    if (!user) {
      return
    }

    const existingLog = monthlyLogs.find(
      (log) => log.goalId === goal.id && log.entryDate === today,
    )

    setSavingGoalIds((current) => [...current, goal.id])
    try {
      await setMonthlyGoalLog({
        userId: user.uid,
        goal,
        entryDate: today,
        completed,
        existingLog,
      })

      const nextLogs = completed
        ? [
            ...monthlyLogs.filter((log) => log.goalId !== goal.id || log.entryDate !== today),
            {
              id: `${user.uid}_${goal.id}_${today}`,
              userId: user.uid,
              goalId: goal.id,
              board: goal.board,
              monthKey: goal.monthKey,
              entryDate: today,
              completed: true,
            },
          ]
        : monthlyLogs.filter((log) => !(log.goalId === goal.id && log.entryDate === today))

      await syncMonthlyAccountabilityPublic({
        userId: user.uid,
        displayName: profile?.displayName || user.displayName || 'DAIL member',
        monthKey: currentMonthKey,
        board: goal.board,
        goals: monthlyGoals,
        logs: nextLogs,
      })
    } catch (error) {
      console.error('Could not save monthly goal check-in', error)
      toast.error('Could not save that goal check-in.')
    } finally {
      setSavingGoalIds((current) => current.filter((item) => item !== goal.id))
    }
  }

  if (loading) {
    return <LoadingScreen fullscreen={false} label="Loading your activity..." />
  }

  return (
    <div className="space-y-5">
      <section className="section-block relative overflow-hidden">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-6">
            <ActivityRings rings={ringData} size={136} strokeWidth={12} />

            <div className="space-y-3">
              <div>
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Daily Score
                </p>
                <p
                  className="tabular-nums text-2xl font-bold tracking-[-0.03em]"
                  style={{ color: 'hsl(var(--ring-move))' }}
                >
                  {dailyScore !== null ? `${dailyScore} / 10` : '0 / 10'}
                  <span className="ml-2 text-xs font-medium text-muted-foreground">
                    ({entries.length}/{activeTrackers.length} logged)
                  </span>
                </p>
              </div>

              <div>
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  My Monthly Goals
                </p>
                <p
                  className="tabular-nums text-2xl font-bold tracking-[-0.03em]"
                  style={{ color: 'hsl(var(--ring-goals))' }}
                >
                  {personalDoneToday} / {personalMonthGoals.length}
                  <span className="ml-2 text-xs font-medium text-muted-foreground">
                    today
                  </span>
                </p>
              </div>

              <div>
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Teniola&apos;s Goals
                </p>
                <p
                  className="tabular-nums text-2xl font-bold tracking-[-0.03em]"
                  style={{ color: 'hsl(var(--ring-tewa))' }}
                >
                  {tewaDoneToday} / {tewaMonthGoals.length}
                  <span className="ml-2 text-xs font-medium text-muted-foreground">
                    today
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="theme-soft-panel self-start px-4 py-3 sm:self-center">
            <p className="section-kicker">Focus day</p>
            <p className="mt-1.5 text-lg font-bold tracking-[-0.02em]">
              {formatFriendlyDay(today)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Close all three rings daily
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard
          accentColor="hsl(var(--ring-move))"
          helper="Consecutive days with at least one entry logged."
          label="Current streak"
          value={`${streak} day${streak === 1 ? '' : 's'}`}
        />
        <MetricCard
          accentColor="hsl(var(--ring-goals))"
          helper="Average score across the last 7 logged days."
          label="Weekly average"
          value={
            weeklySummary.averageScore !== null
              ? `${weeklySummary.averageScore}/10`
              : 'No data'
          }
        />
        <MetricCard
          accentColor="hsl(var(--ring-tewa))"
          helper={`${weeklySummary.completionRate}% tracker completion over the last week.`}
          label="This week"
          value={`${weeklySummary.daysLogged} days`}
        />
      </div>

      <section className="flex flex-wrap items-end justify-between gap-3 border-b border-white/[0.08] pb-3">
        <div>
          <p className="section-kicker">Daily goals</p>
          <h2 className="mt-1 text-xl font-bold tracking-[-0.02em]">
            Today&apos;s check-ins
          </h2>
        </div>
        <Badge variant="outline">{activeTrackers.length} active</Badge>
      </section>

      {activeTrackers.length === 0 ? (
        <EmptyState
          description="Create your first tracker on the Trackers page, then it will appear here for fast daily logging."
          title="No active daily goals yet"
        />
      ) : (
        <div className="space-y-3">
          {paginatedTrackers.items.map((tracker) => (
            <DailyTrackerCard
              key={tracker.id}
              entry={entriesByTrackerId.get(tracker.id)}
              isSaving={savingTrackerIds.includes(tracker.id)}
              tracker={tracker}
              onCheckboxSelect={(value) => handleSave(tracker, value)}
              onClear={() => handleClear(tracker)}
              onRangeSelect={(value) => handleSave(tracker, value)}
            />
          ))}

          <PaginationControls
            itemLabel="daily goals"
            page={paginatedTrackers.page}
            totalItems={paginatedTrackers.totalItems}
            totalPages={paginatedTrackers.totalPages}
            onPageChange={setTrackerPage}
          />
        </div>
      )}

      <section className="space-y-3 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
          <div>
            <p className="section-kicker">Monthly goals check-in</p>
            <h2 className="mt-1 text-xl font-bold tracking-[-0.02em]">
              Daily check-in for monthly goals
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-white/[0.08] bg-white/[0.05] p-1">
              <button
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold transition',
                  goalBoardFilter === 'personal'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                type="button"
                onClick={() => {
                  setGoalBoardFilter('personal')
                  setMonthlyPage(1)
                }}
              >
                My goals
              </button>
              <button
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold transition',
                  goalBoardFilter === 'tewa'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                type="button"
                onClick={() => {
                  setGoalBoardFilter('tewa')
                  setMonthlyPage(1)
                }}
              >
                Teniola&apos;s goals
              </button>
            </div>

            <Button asChild size="sm" variant="outline">
              <Link to="/goals">
                Manage goals
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        </div>

        {activeMonthlyGoals.length === 0 ? (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <p className="text-xs text-muted-foreground">
                {goalBoardFilter === 'tewa'
                  ? "No goals on Teniola's monthly board yet. Load Teniola's template or add goals in Goals."
                  : "No personal monthly goals yet. Load Tolu's or Teniola's December template in Goals."}
              </p>
              <Button asChild size="sm">
                <Link to="/goals">Open Monthly Goals</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {paginatedMonthlyGoals.items.map((goal) => {
              const done = todayCompletedGoalIds.has(goal.id)
              const saving = savingGoalIds.includes(goal.id)
              return (
                <Card key={goal.id}>
                  <CardContent className="flex items-center justify-between gap-3 p-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {goal.title}
                      </p>
                      <p className="text-[0.7rem] text-muted-foreground">
                        {goal.category} • {goal.targetLabel}
                      </p>
                    </div>
                    <button
                      className={cn(
                        'flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition active:scale-95',
                        done
                          ? 'tracker-action-active border-transparent'
                          : 'tracker-action-idle text-foreground',
                      )}
                      disabled={saving}
                      type="button"
                      onClick={() => void handleToggleMonthlyGoal(goal, !done)}
                    >
                      {done ? (
                        <CheckCircle2 className="size-3.5" />
                      ) : (
                        <Circle className="size-3.5" />
                      )}
                      {done ? 'Done' : 'Check off'}
                    </button>
                  </CardContent>
                </Card>
              )
            })}

            <PaginationControls
              itemLabel="monthly goals"
              page={paginatedMonthlyGoals.page}
              totalItems={paginatedMonthlyGoals.totalItems}
              totalPages={paginatedMonthlyGoals.totalPages}
              onPageChange={setMonthlyPage}
            />
          </div>
        )}
      </section>
    </div>
  )
}
