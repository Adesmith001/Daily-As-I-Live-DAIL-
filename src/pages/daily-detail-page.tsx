import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { LoadingScreen } from '@/components/common/loading-screen'
import { PaginationControls } from '@/components/common/pagination-controls'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'
import { formatDateLabel } from '@/lib/date'
import { paginateItems } from '@/lib/monthly-goal-progress'
import { calculateDailyScore } from '@/lib/score'
import { subscribeToEntriesByDate } from '@/services/daily-entry-service'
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

const ITEMS_PER_PAGE = 8

export function DailyDetailPage() {
  const { user } = useAuth()
  const { date = '' } = useParams()
  const [trackers, setTrackers] = useState<TrackerDocument[]>([])
  const [entries, setEntries] = useState<DailyEntryDocument[]>([])
  const [monthlyGoals, setMonthlyGoals] = useState<MonthlyGoalDocument[]>([])
  const [monthlyLogs, setMonthlyLogs] = useState<MonthlyGoalLogDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)

  useEffect(() => {
    if (!user || !date) {
      return
    }

    const unsubscribeTrackers = subscribeToTrackers(user.uid, setTrackers)
    const unsubscribeEntries = subscribeToEntriesByDate(user.uid, date, (nextEntries) => {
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
  }, [date, user])

  const trackersById = useMemo(
    () => new Map(trackers.map((tracker) => [tracker.id, tracker])),
    [trackers],
  )
  const goalsById = useMemo(
    () => new Map(monthlyGoals.map((goal) => [goal.id, goal])),
    [monthlyGoals],
  )
  const sortedEntries = useMemo(
    () =>
      [...entries].sort((left, right) => {
        const leftOrder =
          trackersById.get(left.trackerId)?.displayOrder ?? Number.MAX_SAFE_INTEGER
        const rightOrder =
          trackersById.get(right.trackerId)?.displayOrder ?? Number.MAX_SAFE_INTEGER
        return leftOrder - rightOrder
      }),
    [entries, trackersById],
  )
  const dateGoalLogs = useMemo(
    () => monthlyLogs.filter((log) => log.entryDate === date && log.completed),
    [date, monthlyLogs],
  )

  const combinedItems = useMemo(() => {
    const trackerRows = sortedEntries.map((entry) => {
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
        subtitle: tracker?.description || 'Past entry retained in history.',
        badge: value,
      }
    })

    const goalRows = dateGoalLogs.map((log) => {
      const goal = goalsById.get(log.goalId)
      return {
        id: `goal-${log.id}`,
        title: goal?.title ?? 'Monthly goal',
        subtitle: `${log.board === 'tewa' ? "Oluwateniola's goal" : 'Monthly goal'}${goal?.category ? ` • ${goal.category}` : ''}`,
        badge: 'Done',
      }
    })

    return [...trackerRows, ...goalRows]
  }, [dateGoalLogs, goalsById, sortedEntries, trackersById])

  const paginated = useMemo(
    () => paginateItems(combinedItems, page, ITEMS_PER_PAGE),
    [combinedItems, page],
  )

  const score = calculateDailyScore(entries)

  if (loading) {
    return <LoadingScreen fullscreen={false} label="Loading this day..." />
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost">
        <Link to="/history">
          <ArrowLeft className="size-4" />
          Back to history
        </Link>
      </Button>

      <Card>
        <CardContent className="space-y-3 p-5">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
            Daily detail
          </p>
          <h2 className="text-3xl">{formatDateLabel(date)}</h2>
          <p className="text-sm text-muted-foreground">
            Daily score: {score !== null ? `${score}/10` : 'No score recorded'} •{' '}
            {dateGoalLogs.length} monthly goal{dateGoalLogs.length === 1 ? '' : 's'} completed
          </p>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {paginated.items.map((item) => (
          <Card key={item.id}>
            <CardContent className="flex items-center justify-between gap-4 p-4">
              <div className="flex min-w-0 items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                <div className="min-w-0">
                  <h3 className="break-words text-base font-semibold leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 break-words text-xs text-muted-foreground">
                    {item.subtitle}
                  </p>
                </div>
              </div>
              <Badge>{item.badge}</Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      <PaginationControls
        itemLabel="entries"
        page={paginated.page}
        totalItems={paginated.totalItems}
        totalPages={paginated.totalPages}
        onPageChange={setPage}
      />
    </div>
  )
}
