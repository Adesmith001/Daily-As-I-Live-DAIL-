import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'

import { AccountabilityView } from '@/components/goals/accountability-view'
import { MonthlyGoalBoardView } from '@/components/goals/monthly-goal-board-view'
import { MonthlyGoalFormDialog } from '@/components/goals/monthly-goal-form-dialog'
import { LoadingScreen } from '@/components/common/loading-screen'
import { MetricCard } from '@/components/common/metric-card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/auth-context'
import {
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayKey,
  shiftMonthKey,
} from '@/lib/date'
import {
  isOluwateniolaOyetola,
  isSomadeToluwani,
} from '@/lib/monthly-goal-defaults'
import { getAccountabilityBoards, getOwnedGoalBoard } from '@/lib/monthly-goal-progress'
import {
  copyGoalsFromMonth,
  createMonthlyGoal,
  deleteMonthlyGoal,
  ensureOluwateniolaOyetolaGoals,
  ensureSomadeToluwaniGoals,
  setMonthlyGoalLog,
  subscribeToMonthlyAccountability,
  subscribeToMonthlyGoalLogs,
  subscribeToMonthlyGoals,
  syncMonthlyAccountabilityPublic,
  updateMonthlyGoal,
} from '@/services/monthly-goal-service'
import type {
  MonthlyAccountabilityPublicDocument,
  MonthlyGoalBoard,
  MonthlyGoalDocument,
  MonthlyGoalFormValues,
  MonthlyGoalLogDocument,
} from '@/types/models'

type GoalsTab = 'personal' | 'accountability'

export function MonthlyGoalsPage() {
  const { user, profile } = useAuth()
  const displayName = profile?.displayName || user?.displayName || 'DAIL member'
  const ownBoard = getOwnedGoalBoard(displayName)
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey)
  const [activeTab, setActiveTab] = useState<GoalsTab>('personal')
  const [goals, setGoals] = useState<MonthlyGoalDocument[]>([])
  const [logs, setLogs] = useState<MonthlyGoalLogDocument[]>([])
  const [publicBoards, setPublicBoards] = useState<MonthlyAccountabilityPublicDocument[]>([])
  const [goalsLoaded, setGoalsLoaded] = useState(false)
  const [logsLoaded, setLogsLoaded] = useState(false)
  const [savingGoalIds, setSavingGoalIds] = useState<string[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogBoard, setDialogBoard] = useState<MonthlyGoalBoard>('personal')
  const [editingGoal, setEditingGoal] = useState<MonthlyGoalDocument | null>(null)
  const [savingForm, setSavingForm] = useState(false)
  const defaultGoalsAttempted = useRef<string | null>(null)

  useEffect(() => {
    if (!user) {
      setGoals([])
      setLogs([])
      setGoalsLoaded(true)
      setLogsLoaded(true)
      return
    }

    setGoalsLoaded(false)
    setLogsLoaded(false)

    const unsubGoals = subscribeToMonthlyGoals(user.uid, (nextGoals) => {
      setGoals(nextGoals)
      setGoalsLoaded(true)
    })
    const unsubLogs = subscribeToMonthlyGoalLogs(user.uid, (nextLogs) => {
      setLogs(nextLogs)
      setLogsLoaded(true)
    })

    return () => {
      unsubGoals()
      unsubLogs()
    }
  }, [user])

  useEffect(() => {
    if (!user || !goalsLoaded || monthKey !== getCurrentMonthKey()) {
      return
    }

    const ensureGoals = isOluwateniolaOyetola(displayName)
      ? ensureOluwateniolaOyetolaGoals
      : isSomadeToluwani(displayName)
        ? ensureSomadeToluwaniGoals
        : null
    if (!ensureGoals) {
      return
    }

    const attemptKey = `${user.uid}:${displayName}:${monthKey}`
    if (defaultGoalsAttempted.current === attemptKey) {
      return
    }
    defaultGoalsAttempted.current = attemptKey

    void ensureGoals({
      uid: user.uid,
      displayName,
      monthKey,
    })
      .then((count) => {
        if (count > 0) {
          toast.success(`Added ${count} personal goals`)
        }
      })
      .catch((error) => {
        defaultGoalsAttempted.current = null
        console.error('Could not add personal goals', error)
        toast.error('Could not add your personal goals.')
      })
  }, [displayName, goalsLoaded, monthKey, user])

  useEffect(() => {
    if (!user) {
      setPublicBoards([])
      return
    }

    return subscribeToMonthlyAccountability(monthKey, setPublicBoards)
  }, [monthKey, user])

  // Share each account's own goals; partner copies are not separate people.
  useEffect(() => {
    if (!user || !goalsLoaded || !logsLoaded) {
      return
    }

    void syncMonthlyAccountabilityPublic({
      userId: user.uid,
      displayName,
      monthKey,
      board: ownBoard,
      goals,
      logs,
    }).catch((error) => {
      console.error('Could not sync accountability snapshot', error)
    })
  }, [displayName, goals, goalsLoaded, logs, logsLoaded, monthKey, ownBoard, user])

  const accountabilityBoards = useMemo(
    () => getAccountabilityBoards(publicBoards, user?.uid),
    [publicBoards, user?.uid],
  )

  const personalGoals = useMemo(
    () =>
      goals.filter(
        (goal) => goal.board === ownBoard && goal.monthKey === monthKey,
      ),
    [goals, monthKey, ownBoard],
  )
  const personalLogs = useMemo(
    () =>
      logs.filter(
        (log) => log.board === ownBoard && log.monthKey === monthKey,
      ),
    [logs, monthKey, ownBoard],
  )
  const today = getTodayKey()
  const personalDoneToday = useMemo(() => {
    const doneIds = new Set(
      personalLogs
        .filter((log) => log.entryDate === today && log.completed)
        .map((log) => log.goalId),
    )
    return personalGoals.filter((goal) => goal.isActive && doneIds.has(goal.id)).length
  }, [personalGoals, personalLogs, today])

  const loading = !goalsLoaded || !logsLoaded

  async function handleToggleLog(
    goal: MonthlyGoalDocument,
    entryDate: string,
    completed: boolean,
  ) {
    if (!user) {
      return
    }

    const existingLog = logs.find(
      (log) => log.goalId === goal.id && log.entryDate === entryDate,
    )

    setSavingGoalIds((current) => [...current, goal.id])
    try {
      await setMonthlyGoalLog({
        userId: user.uid,
        goal,
        entryDate,
        completed,
        existingLog,
      })
    } catch (error) {
      console.error('Could not update monthly goal log', error)
      toast.error('Could not save that check-in.')
    } finally {
      setSavingGoalIds((current) => current.filter((item) => item !== goal.id))
    }
  }

  async function handleSubmitForm(values: MonthlyGoalFormValues) {
    if (!user) {
      return
    }

    const nextOrder =
      goals.length > 0
        ? Math.max(...goals.map((item) => item.displayOrder)) + 1
        : 0

    setSavingForm(true)
    try {
      if (editingGoal) {
        await updateMonthlyGoal(editingGoal.id, values)
        toast.success('Monthly goal updated')
      } else {
        await createMonthlyGoal(user.uid, values, nextOrder)
        toast.success('Monthly goal added')
      }
      setDialogOpen(false)
      setEditingGoal(null)
    } catch (error) {
      console.error('Could not save monthly goal', error)
      toast.error('Could not save that monthly goal.')
    } finally {
      setSavingForm(false)
    }
  }

  async function handleDeleteGoal(goal: MonthlyGoalDocument) {
    const confirmed = window.confirm(`Remove "${goal.title}"?`)
    if (!confirmed) {
      return
    }

    try {
      await deleteMonthlyGoal(goal.id)
      toast.success('Goal removed')
    } catch (error) {
      console.error('Could not delete monthly goal', error)
      toast.error('Could not remove that goal.')
    }
  }

  async function handleCopyPreviousMonth(board: MonthlyGoalBoard) {
    if (!user) {
      return
    }

    const previousMonth = shiftMonthKey(monthKey, -1)
    const fallbackSource =
      goals.find(
        (goal) => goal.board === board && goal.monthKey === previousMonth,
      )?.monthKey ??
      goals.find((goal) => goal.board === board && goal.monthKey !== monthKey)
        ?.monthKey

    if (!fallbackSource) {
      toast.info('No goals found in another month to copy.')
      return
    }

    try {
      const count = await copyGoalsFromMonth({
        uid: user.uid,
        board,
        sourceMonthKey: fallbackSource,
        targetMonthKey: monthKey,
        allGoals: goals,
      })
      toast.success(
        count > 0
          ? `Copied ${count} goal${count === 1 ? '' : 's'} from ${formatMonthLabel(fallbackSource)}`
          : 'All goals from that month already exist here.',
      )
    } catch (error) {
      console.error('Could not copy goals', error)
      toast.error('Could not copy goals right now.')
    }
  }

  if (loading) {
    return <LoadingScreen fullscreen={false} label="Loading monthly goals..." />
  }

  return (
    <div className="space-y-5">
      <section className="page-header">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-kicker">Monthly goals & accountability</p>
            <h2 className="mt-1 text-3xl tracking-[-0.05em]">
              {formatMonthLabel(monthKey)}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              type="button"
              variant="outline"
              onClick={() => setMonthKey((current) => shiftMonthKey(current, -1))}
            >
              <ChevronLeft className="size-4" />
              Prev month
            </Button>
            {monthKey !== getCurrentMonthKey() ? (
              <Button
                size="sm"
                type="button"
                variant="ghost"
                onClick={() => setMonthKey(getCurrentMonthKey())}
              >
                Current
              </Button>
            ) : null}
            <Button
              size="sm"
              type="button"
              variant="outline"
              onClick={() => setMonthKey((current) => shiftMonthKey(current, 1))}
            >
              Next month
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <MetricCard
          accentColor="hsl(var(--ring-goals))"
          helper="Your active monthly goals checked off today."
          label="My goals today"
          value={`${personalDoneToday}/${personalGoals.filter((g) => g.isActive).length}`}
        />
        <MetricCard
          accentColor="hsl(var(--ring-move))"
          helper="Shared boards visible for mutual accountability."
          label="Accountability"
          value={`${accountabilityBoards.length} board${accountabilityBoards.length === 1 ? '' : 's'}`}
        />
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as GoalsTab)}>
        <TabsList className="grid-cols-2">
          <TabsTrigger value="personal">My Goals</TabsTrigger>
          <TabsTrigger value="accountability">Accountability</TabsTrigger>
        </TabsList>

        <TabsContent value="personal">
          <MonthlyGoalBoardView
            allGoals={goals}
            board={ownBoard}
            goals={personalGoals}
            logs={personalLogs}
            monthKey={monthKey}
            savingGoalIds={savingGoalIds}
            onAddGoal={() => {
              setDialogBoard(ownBoard)
              setEditingGoal(null)
              setDialogOpen(true)
            }}
            onCopyPreviousMonth={() => handleCopyPreviousMonth(ownBoard)}
            onDeleteGoal={handleDeleteGoal}
            onEditGoal={(goal) => {
              setDialogBoard(ownBoard)
              setEditingGoal(goal)
              setDialogOpen(true)
            }}
            onToggleLog={handleToggleLog}
          />
        </TabsContent>

        <TabsContent value="accountability">
          <AccountabilityView
            boards={accountabilityBoards}
            currentUserId={user?.uid}
          />
        </TabsContent>
      </Tabs>

      <MonthlyGoalFormDialog
        key={
          editingGoal?.id
            ? `${editingGoal.id}-${dialogOpen ? 'open' : 'closed'}`
            : `${dialogBoard}-${monthKey}-${dialogOpen ? 'create' : 'closed'}`
        }
        board={dialogBoard}
        goal={editingGoal}
        isSaving={savingForm}
        monthKey={monthKey}
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) {
            setEditingGoal(null)
          }
        }}
        onSubmit={handleSubmitForm}
      />
    </div>
  )
}
