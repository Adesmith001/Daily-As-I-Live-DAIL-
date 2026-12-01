import { getCurrentWeekDays, parseDateKey } from '@/lib/date'
import type {
  MonthlyAccountabilityPublicDocument,
  MonthlyAccountabilityGoalSummary,
  MonthlyGoalDocument,
  MonthlyGoalLogDocument,
  MonthlyGoalBoard,
} from '@/types/models'

function normalizeName(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, ' ')
}

// Keep the existing Firestore board keys so goals and check-ins retain their IDs.
export function getOwnedGoalBoard(displayName: string): MonthlyGoalBoard {
  return normalizeName(displayName) === 'oyetola teniola' ? 'tewa' : 'personal'
}

export function getAccountabilityBoards(
  boards: MonthlyAccountabilityPublicDocument[],
  currentUserId?: string,
) {
  const partners = ['Somade Toluwani', 'Oyetola Teniola']
  return partners
    .flatMap((displayName) => {
      // Old partner snapshots were labelled Tewa. Resolve their actual owner
      // using that account's named snapshot, never another account's copy.
      const identity = boards.find((board) =>
        normalizeName(board.displayName) === normalizeName(displayName),
      )
      const owned = identity && boards.find((board) =>
        board.userId === identity.userId && board.board === getOwnedGoalBoard(displayName),
      )
      return owned ? [{ ...owned, displayName }] : []
    })
    .sort((left, right) =>
      Number(right.userId === currentUserId) - Number(left.userId === currentUserId) ||
      left.displayName.localeCompare(right.displayName),
    )
}

export interface PaginationResult<T> {
  items: T[]
  page: number
  totalPages: number
  totalItems: number
}

export function paginateItems<T>(
  items: T[],
  requestedPage: number,
  pageSize: number,
): PaginationResult<T> {
  const safePageSize = Math.max(1, pageSize)
  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize))
  const page = Math.min(Math.max(1, requestedPage), totalPages)
  const start = (page - 1) * safePageSize

  return {
    items: items.slice(start, start + safePageSize),
    page,
    totalPages,
    totalItems,
  }
}

export function getCompletedDatesForGoal(
  goalId: string,
  logs: MonthlyGoalLogDocument[],
): string[] {
  const uniqueDates = new Set<string>()
  for (const log of logs) {
    if (log.goalId === goalId && log.completed) {
      uniqueDates.add(log.entryDate)
    }
  }
  return Array.from(uniqueDates).sort()
}

export function countCompletionsInWeek(
  completedDates: string[],
  referenceDateKey: string,
) {
  const weekDays = getCurrentWeekDays(parseDateKey(referenceDateKey))
  const weekSet = new Set(weekDays.map((day) => day.key))
  return completedDates.filter((date) => weekSet.has(date)).length
}

export function buildAccountabilityGoalSummaries(
  goals: MonthlyGoalDocument[],
  logs: MonthlyGoalLogDocument[],
): MonthlyAccountabilityGoalSummary[] {
  const activeGoals = goals.filter((goal) => goal.isActive)
  return activeGoals.map((goal) => ({
    goalId: goal.id,
    category: goal.category,
    title: goal.title,
    targetLabel: goal.targetLabel,
    cadence: goal.cadence,
    targetCount: goal.targetCount,
    completedDates: getCompletedDatesForGoal(goal.id, logs),
  }))
}

export function getGoalProgressPercent(
  completedCount: number,
  targetCount: number,
) {
  if (targetCount <= 0) {
    return 0
  }
  return Math.min(100, Math.round((completedCount / targetCount) * 100))
}
