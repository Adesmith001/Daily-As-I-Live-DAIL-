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
  getGoalCategoryProgress,
  getGoalMonthProgress,
  getGoalProgressPercent,
  getAccountabilityBoards,
  getOwnedGoalBoard,
  paginateItems,
} from '@/lib/monthly-goal-progress'
import {
  isOluwateniolaOyetola,
  isSomadeToluwani,
  OLUWATENIOLA_ALL_GOALS,
  OLUWATENIOLA_OYETOLA_GOALS,
  OLUWATENIOLA_RESTORED_GOALS,
  resolveDefaultTargetCount,
  SOMADE_GOALS,
} from '@/lib/monthly-goal-defaults'
import type {
  MonthlyAccountabilityPublicDocument,
  MonthlyGoalDocument,
  MonthlyGoalLogDocument,
} from '@/types/models'

describe('shared accountability boards', () => {
  it('uses each person’s correct goal set and excludes copies owned by their partner', () => {
    const board = (
      userId: string,
      displayName: string,
      kind: 'personal' | 'tewa',
    ) => {
      const isTeniola = kind === 'tewa'
      return {
        id: `${userId}_2026-12_${kind}`,
        userId,
        displayName,
        board: kind,
        monthKey: '2026-12',
        totalGoals: 1,
        completedTodayCount: 0,
        todayDate: '2026-12-01',
        totalCompletionsThisMonth: 0,
        goals: [
          {
            goalId: `${userId}_${kind}_0`,
            category: isTeniola ? 'Faith' : 'Physical',
            title: isTeniola ? 'Prayers' : 'Pushup',
            targetLabel: 'Daily',
            cadence: 'daily' as const,
            targetCount: 31,
            completedDates: userId === 'teniola' ? ['2026-12-01'] : [],
          },
        ],
      } satisfies MonthlyAccountabilityPublicDocument
    }
    const somade = board('somade', 'Somade Toluwani', 'personal')
    const wrongTeniola = board('teniola', 'Oyetola Teniola', 'personal')
    const teniola = board('teniola', 'Tewa', 'tewa')
    const expectedTeniola = { ...teniola, displayName: 'Oluwateniola Oyetola' }
    const boards = [
      somade,
      wrongTeniola,
      board('somade', 'Teniola', 'tewa'),
      teniola,
      board('someone-else', 'Another member', 'personal'),
    ]

    expect(getAccountabilityBoards(boards, 'somade')).toEqual([
      somade,
      expectedTeniola,
    ])
    expect(getAccountabilityBoards(boards, 'teniola')).toEqual([
      expectedTeniola,
      somade,
    ])
    const selected = getAccountabilityBoards(boards, 'somade')
    expect(selected.map((item) => item.goals.length)).toEqual([1, 1])
    expect(selected[1]?.goals.map((goal) => goal.title)).toContain('Prayers')
    expect(selected[1]?.goals.map((goal) => goal.title)).not.toContain('Pushup')
    expect(selected[1]?.goals[0]?.goalId).toBe('teniola_tewa_0')
    expect(selected[1]?.goals[0]?.completedDates).toEqual(['2026-12-01'])

    for (const currentUserId of ['somade', 'teniola']) {
      const html = renderToStaticMarkup(
        createElement(AccountabilityView, {
          boards: getAccountabilityBoards(boards, currentUserId),
          currentUserId,
        }),
      )
      expect(html).toContain('Somade Toluwani')
      expect(html).toContain('Oluwateniola Oyetola')
      expect(html.match(/>You</g)).toHaveLength(1)
      expect(html).not.toContain('Mark done')
      expect(html).not.toContain('Check off')
      expect(html).not.toContain('Add goal')
    }

    expect(getAccountabilityBoards([somade, wrongTeniola], 'somade')).toEqual([
      somade,
    ])
    expect(
      getAccountabilityBoards(
        [{ ...teniola, displayName: 'Oyetola Teniola' }],
        'teniola',
      ),
    ).toEqual([expectedTeniola])
    expect(getAccountabilityBoards([], 'somade')).toEqual([])
    expect(getAccountabilityBoards([boards[2]!], 'somade')).toEqual([])
  })

  it('routes both the full name and existing alias to the correct goal board', () => {
    expect(getOwnedGoalBoard('Somade Toluwani')).toBe('personal')
    expect(getOwnedGoalBoard(' Oluwateniola  Oyetola ')).toBe('tewa')
    expect(getOwnedGoalBoard(' Oyetola  Teniola ')).toBe('tewa')
  })

  it('does not render template controls on either goal board', () => {
    for (const board of ['personal', 'tewa'] as const) {
      const html = renderToStaticMarkup(
        createElement(MonthlyGoalBoardView, {
          board,
          monthKey: '2026-12',
          goals: [],
          allGoals: [],
          logs: [],
          savingGoalIds: [],
          onAddGoal: () => {},
          onEditGoal: () => {},
          onToggleLog: async () => {},
          onDeleteGoal: async () => {},
          onCopyPreviousMonth: async () => {},
        }),
      )
      expect(html).not.toContain('Templates')
      expect(html).not.toContain('Load ')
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

describe('personal goals and category progress', () => {
  it('defines the original seven categorized goals for Oluwateniola Oyetola', () => {
    expect(OLUWATENIOLA_OYETOLA_GOALS).toHaveLength(7)
    expect(OLUWATENIOLA_OYETOLA_GOALS.map((goal) => goal.category)).toEqual([
      'Faith',
      'Nutrition',
      'Learning',
      'Learning',
      'Fitness',
      'Fitness',
      'Recovery',
    ])
    expect(resolveDefaultTargetCount(OLUWATENIOLA_OYETOLA_GOALS[0]!, '2027-01')).toBe(31)
    expect(resolveDefaultTargetCount(OLUWATENIOLA_OYETOLA_GOALS[1]!, '2027-01')).toBe(26)
    expect(isOluwateniolaOyetola(' Oluwateniola  Oyetola ')).toBe(true)
    expect(isOluwateniolaOyetola('Somade Toluwani')).toBe(false)
  })

  it('restores the older Oluwateniola goals without duplicating Read 2 books', () => {
    expect(OLUWATENIOLA_RESTORED_GOALS).toHaveLength(4)
    expect(OLUWATENIOLA_ALL_GOALS).toHaveLength(11)
    expect(OLUWATENIOLA_ALL_GOALS.slice(0, 7)).toEqual(
      OLUWATENIOLA_OYETOLA_GOALS,
    )
    expect(OLUWATENIOLA_RESTORED_GOALS.map((goal) => goal.title)).toEqual([
      'Exercise at least 5 times a week',
      'Do not eat heavy meals past 7pm',
      'Portion controls',
      'Read at least 5 chapters of the bible daily',
    ])
    expect(OLUWATENIOLA_RESTORED_GOALS.map((goal) => goal.category)).toEqual([
      'Fitness',
      'Nutrition',
      'Nutrition',
      'Learning',
    ])
    expect(
      new Set(OLUWATENIOLA_ALL_GOALS.map((goal) => goal.title.toLowerCase())).size,
    ).toBe(11)
    expect(
      resolveDefaultTargetCount(OLUWATENIOLA_RESTORED_GOALS[0]!, '2027-01'),
    ).toBe(20)
    expect(
      resolveDefaultTargetCount(OLUWATENIOLA_RESTORED_GOALS[1]!, '2027-01'),
    ).toBe(31)
  })

  it('defines exactly eight categorized goals only for Somade Toluwani', () => {
    expect(SOMADE_GOALS).toHaveLength(8)
    expect(SOMADE_GOALS.map((goal) => goal.category)).toEqual([
      'Fitness',
      'Fitness',
      'Fitness',
      'Learning',
      'Learning',
      'Financial Discipline',
      'Financial Discipline',
      'Faith',
    ])
    expect(SOMADE_GOALS.map((goal) => goal.title)).toEqual([
      'Push ups (35-35-35)',
      'Squats (20-20-20)',
      'Situps (20-20-20)',
      'Read 2 books',
      'Read 2 chapters of the Bible',
      'Reduce impulse spending',
      'Check weekly spending',
      'Pray 1 hour daily',
    ])
    expect(SOMADE_GOALS.map((goal) => goal.cadence)).toEqual([
      'weekly_5',
      'weekly_5',
      'weekly_5',
      'monthly_count',
      'daily',
      'daily',
      'weekly_1',
      'daily',
    ])
    expect(
      SOMADE_GOALS.map((goal) => resolveDefaultTargetCount(goal, '2027-01')),
    ).toEqual([20, 20, 20, 2, 31, 31, 4, 31])
    expect(SOMADE_GOALS[4]?.targetLabel).toBe('2 chapters daily')
    expect(SOMADE_GOALS[6]?.targetCount).toBe(4)
    expect(isSomadeToluwani(' Somade   Toluwani ')).toBe(true)
    expect(isSomadeToluwani('Oluwateniola Oyetola')).toBe(false)
    expect(OLUWATENIOLA_OYETOLA_GOALS).toHaveLength(7)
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
      {
        id: 'l4',
        userId: 'u1',
        goalId: 'g1',
        board: 'personal',
        monthKey: '2026-11',
        entryDate: '2026-11-10',
        completed: true,
      },
    ]

    const dates = getCompletedDatesForGoal('g1', logs)
    expect(dates).toEqual(['2026-11-10', '2026-12-01', '2026-12-02'])
    expect(countCompletionsInWeek(dates, '2026-12-03')).toBe(2)

    const summaries = buildAccountabilityGoalSummaries(goals, logs)
    expect(summaries).toHaveLength(1)
    expect(summaries[0]?.completedDates).toEqual([
      '2026-11-10',
      '2026-12-01',
      '2026-12-02',
    ])
    expect(getGoalProgressPercent(10, 20)).toBe(50)
    expect(getGoalMonthProgress(goals, logs, '2026-12')).toEqual({
      completed: 2,
      target: 20,
      percent: 10,
    })
    expect(getGoalCategoryProgress(goals, logs, '2026-12')).toEqual([
      { category: 'Physical', completed: 2, target: 20, percent: 10 },
      { category: 'Mind', completed: 0, target: 0, percent: 0 },
    ])
  })

  it('shows the live overall percentage in the category dropdown trigger', () => {
    const goal: MonthlyGoalDocument = {
      id: 'g1',
      userId: 'u1',
      board: 'personal',
      monthKey: '2026-12',
      category: 'Physical',
      title: 'Move daily',
      targetLabel: 'Daily',
      cadence: 'daily',
      targetCount: 20,
      isActive: true,
      displayOrder: 0,
    }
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
    ]
    const html = renderToStaticMarkup(
      createElement(MonthlyGoalBoardView, {
        board: 'personal',
        monthKey: '2026-12',
        goals: [goal],
        allGoals: [goal],
        logs,
        savingGoalIds: [],
        onAddGoal: () => {},
        onEditGoal: () => {},
        onToggleLog: async () => {},
        onDeleteGoal: async () => {},
        onCopyPreviousMonth: async () => {},
      }),
    )
    expect(html).toContain('Filter goals by category')
    expect(html).toContain('10%')
  })
})
