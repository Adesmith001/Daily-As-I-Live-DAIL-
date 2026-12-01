import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'

import { getTodayKey } from '@/lib/date'
import { db } from '@/lib/firebase'
import { buildAccountabilityGoalSummaries, getOwnedGoalBoard } from '@/lib/monthly-goal-progress'
import {
  resolveTemplateTargetCount,
  type MonthlyGoalTemplate,
} from '@/lib/monthly-goal-templates'
import type {
  MonthlyAccountabilityPublicDocument,
  MonthlyGoalBoard,
  MonthlyGoalDocument,
  MonthlyGoalFormValues,
  MonthlyGoalLogDocument,
} from '@/types/models'

function requireDb() {
  if (!db) {
    throw new Error('Cloud Firestore is not configured.')
  }

  return db
}

export function getMonthlyGoalLogId(userId: string, goalId: string, entryDate: string) {
  return `${userId}_${goalId}_${entryDate}`
}

export function getMonthlyAccountabilityId(
  userId: string,
  monthKey: string,
  board: MonthlyGoalBoard,
) {
  return `${userId}_${monthKey}_${board}`
}

export function subscribeToMonthlyGoals(
  uid: string,
  onData: (goals: MonthlyGoalDocument[]) => void,
  onError?: (error: unknown) => void,
) {
  if (!db) {
    onData([])
    return () => {}
  }

  const goalsQuery = query(collection(db, 'monthlyGoals'), where('userId', '==', uid))

  return onSnapshot(
    goalsQuery,
    (snapshot) => {
      const items = snapshot.docs
        .map((item) => item.data() as MonthlyGoalDocument)
        .sort((left, right) => left.displayOrder - right.displayOrder)
      onData(items)
    },
    (error) => {
      console.error('Could not subscribe to monthly goals', error)
      onData([])
      onError?.(error)
    },
  )
}

export function subscribeToMonthlyGoalLogs(
  uid: string,
  onData: (logs: MonthlyGoalLogDocument[]) => void,
  onError?: (error: unknown) => void,
) {
  if (!db) {
    onData([])
    return () => {}
  }

  const logsQuery = query(collection(db, 'monthlyGoalLogs'), where('userId', '==', uid))

  return onSnapshot(
    logsQuery,
    (snapshot) => {
      onData(snapshot.docs.map((item) => item.data() as MonthlyGoalLogDocument))
    },
    (error) => {
      console.error('Could not subscribe to monthly goal logs', error)
      onData([])
      onError?.(error)
    },
  )
}

export function subscribeToMonthlyAccountability(
  monthKey: string,
  onData: (boards: MonthlyAccountabilityPublicDocument[]) => void,
  onError?: (error: unknown) => void,
) {
  if (!db) {
    onData([])
    return () => {}
  }

  const publicQuery = query(
    collection(db, 'monthlyAccountabilityPublic'),
    where('monthKey', '==', monthKey),
  )

  return onSnapshot(
    publicQuery,
    (snapshot) => {
      const boards = snapshot.docs
        .map((item) => item.data() as MonthlyAccountabilityPublicDocument)
        .sort((left, right) => {
          if (right.completedTodayCount !== left.completedTodayCount) {
            return right.completedTodayCount - left.completedTodayCount
          }
          return right.totalCompletionsThisMonth - left.totalCompletionsThisMonth
        })
      onData(boards)
    },
    (error) => {
      console.error('Could not subscribe to monthly accountability', error)
      onData([])
      onError?.(error)
    },
  )
}

export async function createMonthlyGoal(
  uid: string,
  values: MonthlyGoalFormValues,
  displayOrder: number,
) {
  const database = requireDb()
  const goalRef = doc(collection(database, 'monthlyGoals'))

  await setDoc(goalRef, {
    id: goalRef.id,
    userId: uid,
    board: values.board,
    monthKey: values.monthKey,
    category: values.category.trim() || 'General',
    title: values.title.trim(),
    targetLabel: values.targetLabel.trim() || 'Daily',
    cadence: values.cadence,
    targetCount: Math.max(1, Math.min(365, Math.round(values.targetCount))),
    isActive: values.isActive,
    displayOrder,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  } satisfies Omit<MonthlyGoalDocument, 'createdAt' | 'updatedAt'> & {
    createdAt: unknown
    updatedAt: unknown
  })
}

export async function updateMonthlyGoal(
  goalId: string,
  values: Partial<MonthlyGoalFormValues>,
) {
  await updateDoc(doc(requireDb(), 'monthlyGoals', goalId), {
    ...(values.category !== undefined ? { category: values.category.trim() || 'General' } : {}),
    ...(values.title !== undefined ? { title: values.title.trim() } : {}),
    ...(values.targetLabel !== undefined ? { targetLabel: values.targetLabel.trim() } : {}),
    ...(values.cadence !== undefined ? { cadence: values.cadence } : {}),
    ...(values.targetCount !== undefined
      ? { targetCount: Math.max(1, Math.min(365, Math.round(values.targetCount))) }
      : {}),
    ...(values.isActive !== undefined ? { isActive: values.isActive } : {}),
    updatedAt: serverTimestamp(),
  })
}

export async function deleteMonthlyGoal(goalId: string) {
  await deleteDoc(doc(requireDb(), 'monthlyGoals', goalId))
}

export async function importMonthlyGoalTemplate(params: {
  uid: string
  board: MonthlyGoalBoard
  monthKey: string
  template: MonthlyGoalTemplate
  existingGoals: MonthlyGoalDocument[]
}) {
  const database = requireDb()
  const existingTitles = new Set(
    params.existingGoals
      .filter((goal) => goal.board === params.board && goal.monthKey === params.monthKey)
      .map((goal) => goal.title.trim().toLowerCase()),
  )

  const toImport = params.template.items.filter(
    (item) => !existingTitles.has(item.title.trim().toLowerCase()),
  )

  if (toImport.length === 0) {
    return 0
  }

  let nextOrder =
    params.existingGoals.length > 0
      ? Math.max(...params.existingGoals.map((goal) => goal.displayOrder)) + 1
      : 0

  const batch = writeBatch(database)
  for (const item of toImport) {
    const goalRef = doc(collection(database, 'monthlyGoals'))
    batch.set(goalRef, {
      id: goalRef.id,
      userId: params.uid,
      board: params.board,
      monthKey: params.monthKey,
      category: item.category,
      title: item.title,
      targetLabel: item.targetLabel,
      cadence: item.cadence,
      targetCount: resolveTemplateTargetCount(item, params.monthKey),
      isActive: true,
      displayOrder: nextOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    nextOrder += 1
  }

  await batch.commit()
  return toImport.length
}

export async function copyGoalsFromMonth(params: {
  uid: string
  board: MonthlyGoalBoard
  sourceMonthKey: string
  targetMonthKey: string
  allGoals: MonthlyGoalDocument[]
}) {
  const database = requireDb()
  const sourceGoals = params.allGoals.filter(
    (goal) => goal.board === params.board && goal.monthKey === params.sourceMonthKey,
  )
  const existingTitles = new Set(
    params.allGoals
      .filter((goal) => goal.board === params.board && goal.monthKey === params.targetMonthKey)
      .map((goal) => goal.title.trim().toLowerCase()),
  )

  const toCopy = sourceGoals.filter(
    (goal) => !existingTitles.has(goal.title.trim().toLowerCase()),
  )

  if (toCopy.length === 0) {
    return 0
  }

  let nextOrder =
    params.allGoals.length > 0
      ? Math.max(...params.allGoals.map((goal) => goal.displayOrder)) + 1
      : 0

  const batch = writeBatch(database)
  for (const goal of toCopy) {
    const goalRef = doc(collection(database, 'monthlyGoals'))
    batch.set(goalRef, {
      id: goalRef.id,
      userId: params.uid,
      board: params.board,
      monthKey: params.targetMonthKey,
      category: goal.category,
      title: goal.title,
      targetLabel: goal.targetLabel,
      cadence: goal.cadence,
      targetCount: goal.targetCount,
      isActive: goal.isActive,
      displayOrder: nextOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    nextOrder += 1
  }

  await batch.commit()
  return toCopy.length
}

export async function setMonthlyGoalLog(params: {
  userId: string
  goal: MonthlyGoalDocument
  entryDate: string
  completed: boolean
  existingLog?: MonthlyGoalLogDocument
}) {
  if (params.goal.userId !== params.userId) {
    throw new Error('You can only check in on your own goals.')
  }
  const database = requireDb()
  const id = getMonthlyGoalLogId(params.userId, params.goal.id, params.entryDate)
  const logRef = doc(database, 'monthlyGoalLogs', id)

  if (!params.completed) {
    await deleteDoc(logRef)
    return
  }

  await setDoc(logRef, {
    id,
    userId: params.userId,
    goalId: params.goal.id,
    board: params.goal.board,
    monthKey: params.goal.monthKey,
    entryDate: params.entryDate,
    completed: true,
    createdAt: params.existingLog?.createdAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  } satisfies Omit<MonthlyGoalLogDocument, 'createdAt' | 'updatedAt'> & {
    createdAt: unknown
    updatedAt: unknown
  })
}

export async function syncMonthlyAccountabilityPublic(params: {
  userId: string
  displayName: string
  monthKey: string
  board: MonthlyGoalBoard
  goals: MonthlyGoalDocument[]
  logs: MonthlyGoalLogDocument[]
}) {
  if (params.board !== getOwnedGoalBoard(params.displayName)) {
    return
  }
  const database = requireDb()
  const boardGoals = params.goals.filter(
    (goal) => goal.userId === params.userId && goal.board === params.board && goal.monthKey === params.monthKey,
  )
  const boardLogs = params.logs.filter(
    (log) => log.userId === params.userId && log.board === params.board && log.monthKey === params.monthKey,
  )

  const summaries = buildAccountabilityGoalSummaries(boardGoals, boardLogs)
  const today = getTodayKey()
  const completedTodayCount = summaries.filter((item) =>
    item.completedDates.includes(today),
  ).length
  const totalCompletionsThisMonth = summaries.reduce(
    (total, item) => total + item.completedDates.length,
    0,
  )

  const docId = getMonthlyAccountabilityId(params.userId, params.monthKey, params.board)
  await setDoc(
    doc(database, 'monthlyAccountabilityPublic', docId),
    {
      id: docId,
      userId: params.userId,
      displayName: params.displayName.trim() || 'DAIL member',
      monthKey: params.monthKey,
      board: params.board,
      totalGoals: summaries.length,
      completedTodayCount,
      todayDate: today,
      totalCompletionsThisMonth,
      goals: summaries,
      updatedAt: serverTimestamp(),
    } satisfies Omit<MonthlyAccountabilityPublicDocument, 'updatedAt'> & {
      updatedAt: unknown
    },
    { merge: true },
  )
}
