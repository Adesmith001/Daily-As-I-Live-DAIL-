import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { AccountabilityView } from '@/components/goals/accountability-view'
import { MonthlyGoalBoardView } from '@/components/goals/monthly-goal-board-view'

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
  getOwnedGoalBoard,
  paginateItems,
} from '@/lib/monthly-goal-progress'
import {
  MONTHLY_GOAL_TEMPLATES,
  resolveTemplateTargetCount,
} from '@/lib/monthly-goal-templates'
import type { MonthlyAccountabilityPublicDocument, MonthlyGoalDocument, MonthlyGoalLogDocument } from '@/types/models'

describe('shared accountability boards', () => {
  it('uses each person’s correct goal set and excludes copies owned by their partner', () => {
    const board = (userId: string, displayName: string, kind: 'personal' | 'tewa') => ({
      id: `${userId}_2026-12_${kind}`,
      userId,
      displayName,
      board: kind,
      monthKey: '2026-12',
      totalGoals: kind === 'personal' ? 12 : 5,
      completedTodayCount: 0,
      todayDate: '2026-12-01',
      totalCompletionsThisMonth: 0,
      goals: MONTHLY_GOAL_TEMPLATES.find((template) =>
        template.id === (kind === 'personal' ? 'tolu' : 'teniola'),
      )!.items.map((item, index) => ({
        ...item,
        goalId: `${userId}_${kind}_${index}`,
        targetCount: item.targetCount ?? 31,
        completedDates: userId === 'teniola' ? ['2026-12-01'] : [],
      })),
    } satisfies MonthlyAccountabilityPublicDocument)
    const somade = board('somade', 'Somade Toluwani', 'personal')
    const wrongTeniola = board('teniola', 'Oyetola Teniola', 'personal')
    const teniola = board('teniola', 'Tewa', 'tewa')
    const expectedTeniola = { ...teniola, displayName: 'Oyetola Teniola' }
    const boards = [
      somade,
      wrongTeniola,
      board('somade', 'Teniola', 'tewa'),
      teniola,
      board('someone-else', 'Another member', 'personal'),
    ]

    expect(getAccountabilityBoards(boards, 'somade')).toEqual([somade, expectedTeniola])
    expect(getAccountabilityBoards(boards, 'teniola')).toEqual([expectedTeniola, somade])
    const selected = getAccountabilityBoards(boards, 'somade')
    expect(selected.map((item) => item.goals.length)).toEqual([12, 5])
    expect(selected[1].goals.map((goal) => goal.title)).toContain('Portion controls')
    expect(selected[1].goals.map((goal) => goal.title)).not.toContain('Pushup: 100 (35-35-30)')
    expect(selected[1].goals[0].goalId).toBe('teniola_tewa_0')
    expect(selected[1].goals[0].completedDates).toEqual(['2026-12-01'])
    for (const currentUserId of ['somade', 'teniola']) {
      const html = renderToStaticMarkup(createElement(AccountabilityView, {
        boards: getAccountabilityBoards(boards, currentUserId),
        currentUserId,
      }))
      expect(html).toContain('Somade Toluwani')
      expect(html).toContain('Oyetola Teniola')
      expect(html.match(/>You</g)).toHaveLength(1)
      expect(html).not.toContain('Mark done')
      expect(html).not.toContain('Check off')
      expect(html).not.toContain('Add goal')
    }
    expect(getAccountabilityBoards([somade, wrongTeniola], 'somade')).toEqual([somade])
    expect(getAccountabilityBoards([{ ...teniola, displayName: 'Oyetola Teniola' }], 'teniola')).toEqual([expectedTeniola])
    expect(getAccountabilityBoards([], 'somade')).toEqual([])
    expect(getAccountabilityBoards([boards[2]], 'somade')).toEqual([])
  })

  it('routes own check-ins according to the signed-in person', () => {
    expect(getOwnedGoalBoard('Somade Toluwani')).toBe('personal')
    expect(getOwnedGoalBoard(' Oyetola  Teniola ')).toBe('tewa')
  })

  it('offers each account only its own starter template', () => {
    for (const [name, ownTemplate, otherTemplate] of [
      ['Somade Toluwani', 'Load Tolu template', 'Load Teniola template'],
      ['Oyetola Teniola', 'Load Teniola template', 'Load Tolu template'],
    ]) {
      const html = renderToStaticMarkup(createElement(MonthlyGoalBoardView, {
        board: getOwnedGoalBoard(name),
        monthKey: '2026-12',
        goals: [], allGoals: [], logs: [], savingGoalIds: [],
        onAddGoal: () => {}, onEditGoal: () => {},
        onToggleLog: async () => {}, onDeleteGoal: async () => {},
        onImportTemplate: async () => {}, onCopyPreviousMonth: async () => {},
      }))
      expect(html).toContain(ownTemplate)
      expect(html).not.toContain(otherTemplate)
    }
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
