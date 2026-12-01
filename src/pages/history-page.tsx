import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, CheckCircle2, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'

import { EmptyState } from '@/components/common/empty-state'
import { LoadingScreen } from '@/components/common/loading-screen'
import { MetricCard } from '@/components/common/metric-card'
import { PaginationControls } from '@/components/common/pagination-controls'
import { HistoryCalendarChart } from '@/components/history/history-calendar-chart'
import { HistoryChart } from '@/components/history/history-chart'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'
import {
  formatDateLabel,
  formatMonthLabel,
  formatShortDateLabel,
  getCurrentMonthKey,
  getMonthDateKeys,
  getMonthKeyFromDateKey,
  getTodayKey,
} from '@/lib/date'
import { paginateItems } from '@/lib/monthly-goal-progress'
import {
  buildDailySummaries,
  buildWeeklySummary,
  calculateBestStreak,
  calculateCurrentStreak,
} from '@/lib/score'
import { subscribeToHistoryEntries } from '@/services/daily-entry-service'
import {
  subscribeToMonthlyGoalLogs,
  subscribeToMonthlyGoals,
} from '@/services/monthly-goal-service'
import { subscribeToTrackers } from '@/services/tracker-service'
import type {
  DailyEntryDocument,
  MonthlyGoalDocument,
  MonthlyGoalLogDocument,
  TrackerDocument,
} from '@/types/models'

const DAY_ENTRIES_PER_PAGE = 5
const SUMMARY_DAYS_PER_PAGE = 5

export function HistoryPage() {
  const { user } = useAuth()
  const [trackers, setTrackers] = useState<TrackerDocument[]>([])
  const [entries, setEntries] = useState<DailyEntryDocument[]>([])
  const [monthlyGoals, setMonthlyGoals] = useState<MonthlyGoalDocument[]>([])
  const [monthlyLogs, setMonthlyLogs] = useState<MonthlyGoalLogDocument[]>([])
  const [loading, setLoading] = useState(true)

  const today = getTodayKey()
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey)
  const [selectedDate, setSelectedDate] = useState(today)
  const [dayDetailPage, setDayDetailPage] = useState(1)
  const [summaryPage, setSummaryPage] = useState(1)

  useEffect(() => {
    if (!user) {
      return
    }

    const unsubscribeTrackers = subscribeToTrackers(user.uid, setTrackers)
    const unsubscribeEntries = subscribeToHistoryEntries(user.uid, (nextEntries) => {
      setEntries(nextEntries)
      setLoading(false)
    })
    const unsubscribeGoals = subscribeToMonthlyGoals(user.uid, setMonthlyGoals)
    const unsubscribeGoalLogs = subscribeToMonthlyGoalLogs(user.uid, setMonthlyLogs)

    return () => {
      unsubscribeTrackers()
      unsubscribeEntries()
      unsubscribeGoals()
      unsubscribeGoalLogs()
    }
  }, [user])

  const summaries = useMemo(() => buildDailySummaries(entries, trackers), [entries, trackers])
  const summariesByDate = useMemo(
    () => new Map(summaries.map((summary) => [summary.date, summary])),
    [summaries],
  )
  const trackersById = useMemo(
    () => new Map(trackers.map((tracker) => [tracker.id, tracker])),
    [trackers],
  )
  const goalsById = useMemo(
    () => new Map(monthlyGoals.map((goal) => [goal.id, goal])),
    [monthlyGoals],
  )

  const monthlyGoalCountsByDate = useMemo(() => {
    const counts = new Map<string, number>()
    for (const log of monthlyLogs) {
      if (log.completed) {
        counts.set(log.entryDate, (counts.get(log.entryDate) ?? 0) + 1)
      }
    }
    return counts
  }, [monthlyLogs])

  const weeklySummary = buildWeeklySummary(summaries)
  const currentStreak = calculateCurrentStreak(summaries)
  const bestStreak = calculateBestStreak(summaries)

  const monthChartData = useMemo(
    () =>
      getMonthDateKeys(monthKey).map((date) => ({
        date,
        label: formatShortDateLabel(date),
        score: summariesByDate.get(date)?.score ?? null,
      })),
    [monthKey, summariesByDate],
  )

  const monthSummaries = useMemo(
    () => summaries.filter((summary) => getMonthKeyFromDateKey(summary.date) === monthKey),
    [monthKey, summaries],
  )

  const paginatedMonthSummaries = useMemo(
    () => paginateItems(monthSummaries, summaryPage, SUMMARY_DAYS_PER_PAGE),
    [monthSummaries, summaryPage],
  )

  const selectedDayEntries = useMemo(() => {
    const dayEntries = entries.filter((entry) => entry.entryDate === selectedDate)
    return dayEntries.sort((left, right) => {
      const leftOrder =
        trackersById.get(left.trackerId)?.displayOrder ?? Number.MAX_SAFE_INTEGER
      const rightOrder =
        trackersById.get(right.trackerId)?.displayOrder ?? Number.MAX_SAFE_INTEGER
      return leftOrder - rightOrder
    })
  }, [entries, selectedDate, trackersById])

  const selectedDayGoalLogs = useMemo(
    () =>
      monthlyLogs.filter(
        (log) => log.entryDate === selectedDate && log.completed,
      ),
    [monthlyLogs, selectedDate],
  )

  const selectedDayItems = useMemo(() => {
    const trackerItems = selectedDayEntries.map((entry) => {
      const tracker = trackersById.get(entry.trackerId)
      const value =
        entry.checkboxValue !== null
          ? entry.checkboxValue
            ? 'Completed'
            : 'Not today'
          : `${entry.rangeValue}/10`
      return {
        id: `tracker-${entry.id}`,
        title: tracker?.name ?? 'Deleted tracker',
        kind: 'Daily goal',
        value,
        done: entry.checkboxValue === true || (entry.rangeValue !== null && entry.rangeValue >= 5),
      }
    })

    const goalItems = selectedDayGoalLogs.map((log) => {
      const goal = goalsById.get(log.goalId)
      return {
        id: `goal-${log.id}`,
        title: goal?.title ?? 'Monthly goal',
        kind: log.board === 'tewa' ? "Teniola's goal" : 'Monthly goal',
        value: 'Done',
        done: true,
      }
    })

    return [...trackerItems, ...goalItems]
  }, [goalsById, selectedDayEntries, selectedDayGoalLogs, trackersById])

  const paginatedDayItems = useMemo(
    () => paginateItems(selectedDayItems, dayDetailPage, DAY_ENTRIES_PER_PAGE),
    [dayDetailPage, selectedDayItems],
  )

  const selectedSummary = summariesByDate.get(selectedDate)

  function handleChangeMonth(nextMonthKey: string) {
    setMonthKey(nextMonthKey)
    setSummaryPage(1)
    setDayDetailPage(1)
    if (getMonthKeyFromDateKey(selectedDate) !== nextMonthKey) {
      const nextDefault =
        nextMonthKey === getCurrentMonthKey() ? today : `${nextMonthKey}-01`
      setSelectedDate(nextDefault)
    }
  }

  function handleSelectDate(dateKey: string) {
    setSelectedDate(dateKey)
    setDayDetailPage(1)
    const dateMonth = getMonthKeyFromDateKey(dateKey)
    if (dateMonth !== monthKey) {
      setMonthKey(dateMonth)
      setSummaryPage(1)
    }
  }

  if (loading) {
    return <LoadingScreen fullscreen={false} label="Loading history..." />
  }

  const hasAnyHistory = summaries.length > 0 || monthlyLogs.length > 0

  if (!hasAnyHistory) {
    return (
      <EmptyState
        description="Start logging daily trackers or monthly goals and your calendar chart will appear here."
        title="No history yet"
      />
    )
  }

  return (
    <div className="space-y-5">
      <section className="page-header">
        <p className="section-kicker">Reflection</p>
        <h2 className="text-3xl tracking-[-0.05em]">History calendar & charts</h2>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          Tap any day on the calendar chart to inspect what you completed on that day.
        </p>
      </section>

      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard
          accentColor="hsl(var(--ring-move))"
          helper="Days in a row with at least one logged entry."
          label="Current streak"
          value={`${currentStreak} days`}
        />
        <MetricCard
          accentColor="hsl(var(--ring-goals))"
          helper="Your longest recorded run so far."
          label="Best streak"
          value={`${bestStreak} days`}
        />
        <MetricCard
          accentColor="hsl(var(--ring-tewa))"
          helper={`${weeklySummary.daysLogged} logged days and ${weeklySummary.completionRate}% completion this week.`}
          label="Weekly summary"
          value={
            weeklySummary.averageScore !== null
              ? `${weeklySummary.averageScore}/10`
              : 'No data'
          }
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <HistoryCalendarChart
          monthKey={monthKey}
          monthlyGoalCountsByDate={monthlyGoalCountsByDate}
          selectedDate={selectedDate}
          summariesByDate={summariesByDate}
          onChangeMonth={handleChangeMonth}
          onSelectDate={handleSelectDate}
        />

        <section className="section-block flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
              <div>
                <p className="section-kicker">Selected day</p>
                <h3 className="mt-1 text-xl font-semibold tracking-[-0.02em]">
                  {formatDateLabel(selectedDate)}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <Badge>
                  {selectedSummary?.score !== null && selectedSummary?.score !== undefined
                    ? `${selectedSummary.score}/10`
                    : 'No daily score'}
                </Badge>
                <Button asChild size="sm" variant="ghost">
                  <Link to={`/history/${selectedDate}`}>
                    Full view
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </Button>
              </div>
            </div>

            {selectedDayItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-5 text-center">
                <p className="text-sm font-medium text-foreground">
                  No activity logged on this day
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Tap another highlighted day on the calendar to inspect its entries.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {paginatedDayItems.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/35 px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {item.done ? (
                        <CheckCircle2 className="size-4 shrink-0 text-primary" />
                      ) : (
                        <Circle className="size-4 shrink-0 text-muted-foreground" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {item.title}
                        </p>
                        <p className="text-[0.7rem] text-muted-foreground">{item.kind}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className="shrink-0">
                      {item.value}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          <PaginationControls
            itemLabel="entries"
            page={paginatedDayItems.page}
            totalItems={paginatedDayItems.totalItems}
            totalPages={paginatedDayItems.totalPages}
            onPageChange={setDayDetailPage}
          />
        </section>
      </div>

      <HistoryChart
        data={monthChartData}
        selectedDate={selectedDate}
        title={`${formatMonthLabel(monthKey)} score chart`}
        onSelectDate={handleSelectDate}
      />

      {monthSummaries.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">
              {formatMonthLabel(monthKey)} logged days
            </h3>
            <Badge variant="outline">{monthSummaries.length} days</Badge>
          </div>

          <div className="space-y-2.5">
            {paginatedMonthSummaries.items.map((summary) => (
              <Card
                key={summary.date}
                className={summary.date === selectedDate ? 'ring-1 ring-primary/50' : ''}
              >
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {formatDateLabel(summary.date)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {summary.entryCount} daily entries
                      {monthlyGoalCountsByDate.get(summary.date)
                        ? ` • ${monthlyGoalCountsByDate.get(summary.date)} monthly goals`
                        : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>
                      {summary.score !== null ? `${summary.score}/10` : 'No score'}
                    </Badge>
                    <Button
                      size="sm"
                      type="button"
                      variant="outline"
                      onClick={() => handleSelectDate(summary.date)}
                    >
                      Inspect
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <PaginationControls
            itemLabel="days"
            page={paginatedMonthSummaries.page}
            totalItems={paginatedMonthSummaries.totalItems}
            totalPages={paginatedMonthSummaries.totalPages}
            onPageChange={setSummaryPage}
          />
        </section>
      ) : null}
    </div>
  )
}
