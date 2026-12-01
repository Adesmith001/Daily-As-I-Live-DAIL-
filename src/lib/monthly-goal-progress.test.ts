import { describe, expect, it } from 'vitest'

import {
  getDaysInMonth,
  getMonthCalendarCells,
  shiftMonthKey,
} from '@/lib/date'
import {
  buildAccountabilityGoalSummaries,
  countCompletionsInWeek,
  getCompletedDatesForGoal,
  getGoalProgressPercent,
  getAccountabilityBoards,
  paginateItems,
} from '@/lib/monthly-goal-progress'
import {
  MONTHLY_GOAL_TEMPLATES,
  resolveTemplateTargetCount,
} from '@/lib/monthly-goal-templates'
import type { MonthlyAccountabilityPublicDocument, MonthlyGoalDocument, MonthlyGoalLogDocument } from '@/types/models'

describe('shared accountability boards', () => {
  it('shows only the couple’s personal boards for either signed-in partner', () => {
    const board = (userId: string, displayName: string, kind: 'personal' | 'tewa') => ({
      id: `${userId}_2026-12_${kind}`,
      userId,
      displayName,
      board: kind,
      monthKey: '2026-12',
      totalGoals: 0,
      completedTodayCount: 0,
      todayDate: '2026-12-01',
      totalCompletionsThisMonth: 0,
      goals: [],
    } satisfies MonthlyAccountabilityPublicDocument)
    const somade = board('somade', 'Somade Toluwani', 'personal')
    const teniola = board('teniola', 'Oyetola Teniola', 'personal')
    const boards = [
      somade,
      teniola,
      board('somade', 'Teniola', 'tewa'),
      board('teniola', 'Teniola', 'tewa'),
      board('someone-else', 'Another member', 'personal'),
    ]

    expect(getAccountabilityBoards(boards, 'somade')).toEqual([somade, teniola])
    expect(getAccountabilityBoards(boards, 'teniola')).toEqual([teniola, somade])
    expect(getAccountabilityBoards([], 'somade')).toEqual([])
    expect(getAccountabilityBoards([boards[2]], 'somade')).toEqual([])
  })
})

describe('paginateItems', () => {
  it('slices items and clamps out-of-range page numbers', () => {
    const data = [1, 2, 3, 4, 5, 6, 7]
    expect(paginateItems(data, 1, 3)).toEqual({
      items: [1, 2, 3],
      page: 1,
      totalPages: 3,
      totalItems: 7,
    })
    expect(paginateItems(data, 3, 3)).toEqual({
      items: [7],
      page: 3,
      totalPages: 3,
      totalItems: 7,
    })
    expect(paginateItems(data, 99, 3).page).toBe(3)
    expect(paginateItems(data, 0, 3).page).toBe(1)
  })
})

describe('calendar & date helpers', () => {
  it('builds Monday-first calendar grid cells for December 2026', () => {
    // 2026-12-01 is Tuesday -> 1 leading blank (Monday)
    const cells = getMonthCalendarCells('2026-12')
    expect(cells[0]).toEqual({ dateKey: null, dayNumber: null })
    expect(cells[1]).toEqual({ dateKey: '2026-12-01', dayNumber: 1 })
    expect(cells.filter((cell) => cell.dateKey !== null)).toHaveLength(31)
    expect(cells.length % 7).toBe(0)
  })

  it('shifts month keys and computes days in month', () => {
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01')
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12')
    expect(getDaysInMonth('2026-12')).toBe(31)
  })
})

describe('monthly goal templates and progress', () => {
  it('includes Tolu and Teniola templates with expected items', () => {
    const tolu = MONTHLY_GOAL_TEMPLATES.find((template) => template.id === 'tolu')
    const teniola = MONTHLY_GOAL_TEMPLATES.find((template) => template.id === 'teniola')

    expect(tolu?.items).toHaveLength(12)
    expect(teniola?.items).toHaveLength(5)
    expect(resolveTemplateTargetCount(tolu!.items[4], '2026-12')).toBe(31)
  })

  it('builds accountability summaries and weekly completion counts', () => {
    const goals: MonthlyGoalDocument[] = [
      {
        id: 'g1',
        userId: 'u1',
        board: 'personal',
        monthKey: '2026-12',
        category: 'Physical',
        title: 'Pushup: 100 (35-35-30)',
        targetLabel: '5x weekly',
        cadence: 'weekly_5',
        targetCount: 20,
        isActive: true,
        displayOrder: 0,
      },
      {
        id: 'g2',
        userId: 'u1',
        board: 'personal',
        monthKey: '2026-12',
        category: 'Mind',
        title: 'Paused goal',
        targetLabel: 'Daily',
        cadence: 'daily',
        targetCount: 31,
        isActive: false,
        displayOrder: 1,
      },
    ]

    const logs: MonthlyGoalLogDocument[] = [
      {
        id: 'l1',
        userId: 'u1',
        goalId: 'g1',
        board: 'personal',
        monthKey: '2026-12',
        entryDate: '2026-12-01',
        completed: true,
      },
      {
        id: 'l2',
        userId: 'u1',
        goalId: 'g1',
        board: 'personal',
        monthKey: '2026-12',
        entryDate: '2026-12-02',
        completed: true,
      },
      {
        id: 'l3',
        userId: 'u1',
        goalId: 'g1',
        board: 'personal',
        monthKey: '2026-12',
        entryDate: '2026-12-10',
        completed: false,
      },
    ]

    const dates = getCompletedDatesForGoal('g1', logs)
    expect(dates).toEqual(['2026-12-01', '2026-12-02'])
    expect(countCompletionsInWeek(dates, '2026-12-03')).toBe(2)

    const summaries = buildAccountabilityGoalSummaries(goals, logs)
    expect(summaries).toHaveLength(1)
    expect(summaries[0]?.completedDates).toEqual(['2026-12-01', '2026-12-02'])
    expect(getGoalProgressPercent(10, 20)).toBe(50)
  })
})
