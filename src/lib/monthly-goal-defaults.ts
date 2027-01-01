import { getDaysInMonth } from '@/lib/date'
import type { MonthlyGoalCadence } from '@/types/models'

export interface MonthlyGoalDefaultItem {
  category: string
  title: string
  targetLabel: string
  cadence: MonthlyGoalCadence
  /** Omit for daily goals to use the number of days in the selected month. */
  targetCount?: number
}

// The older Oyetola Teniola label is kept as an alias so existing accounts do
// not lose their goal board when the fuller name is used.
export const OLUWATENIOLA_OYETOLA_NAMES = [
  'oluwateniola oyetola',
  'oyetola teniola',
] as const

function normalizeDisplayName(displayName: string) {
  return displayName.trim().toLowerCase().replace(/\s+/g, ' ')
}

export function isOluwateniolaOyetola(displayName: string) {
  const normalized = normalizeDisplayName(displayName)
  return OLUWATENIOLA_OYETOLA_NAMES.includes(
    normalized as (typeof OLUWATENIOLA_OYETOLA_NAMES)[number],
  )
}

export const SOMADE_GOAL_NAMES = ['somade toluwani'] as const

export function isSomadeToluwani(displayName: string) {
  const normalized = normalizeDisplayName(displayName)
  return SOMADE_GOAL_NAMES.includes(
    normalized as (typeof SOMADE_GOAL_NAMES)[number],
  )
}

/**
 * These goals are added directly to Oluwateniola Oyetola's own board. They are
 * deliberately not exposed as a template or offered to other accounts.
 */
export const OLUWATENIOLA_OYETOLA_GOALS: MonthlyGoalDefaultItem[] = [
  {
    category: 'Faith',
    title: 'Prayers from 12:00 AM - 12:15 AM',
    targetLabel: '31 days',
    cadence: 'daily',
    targetCount: 31,
  },
  {
    category: 'Nutrition',
    title: 'Take a glass of Tepache on an empty stomach',
    targetLabel: '26 days',
    cadence: 'daily',
    targetCount: 26,
  },
  {
    category: 'Learning',
    title: 'Read 2 books',
    targetLabel: '2 books this month',
    cadence: 'monthly_count',
    targetCount: 2,
  },
  {
    category: 'Learning',
    title: 'Take a course',
    targetLabel: '1 course this month',
    cadence: 'monthly_count',
    targetCount: 1,
  },
  {
    category: 'Fitness',
    title: '10k steps daily',
    targetLabel: 'Daily - 10,000 steps',
    cadence: 'daily',
  },
  {
    category: 'Fitness',
    title: 'Instagram exercises',
    targetLabel: 'Daily',
    cadence: 'daily',
  },
  {
    category: 'Recovery',
    title: 'Remove the exercise daily',
    targetLabel: 'Daily',
    cadence: 'daily',
  },
]

/**
 * Restore the goals from the former Teniola template that are not already in
 * the current seven. "Read 2 books" is intentionally not duplicated here.
 * These remain direct defaults; no template UI is restored.
 */
export const OLUWATENIOLA_RESTORED_GOALS: MonthlyGoalDefaultItem[] = [
  {
    category: 'Fitness',
    title: 'Exercise at least 5 times a week',
    targetLabel: '5x weekly',
    cadence: 'weekly_5',
    targetCount: 20,
  },
  {
    category: 'Nutrition',
    title: 'Do not eat heavy meals past 7pm',
    targetLabel: 'Daily (before 7pm)',
    cadence: 'daily',
  },
  {
    category: 'Nutrition',
    title: 'Portion controls',
    targetLabel: 'Daily',
    cadence: 'daily',
  },
  {
    category: 'Learning',
    title: 'Read at least 5 chapters of the bible daily',
    targetLabel: 'Daily (5 chapters)',
    cadence: 'daily',
  },
]

export const OLUWATENIOLA_ALL_GOALS: MonthlyGoalDefaultItem[] = [
  ...OLUWATENIOLA_OYETOLA_GOALS,
  ...OLUWATENIOLA_RESTORED_GOALS,
]

/**
 * Somade's eight personal goals are deliberately owner-scoped. They are not
 * templates and are never added to Oluwateniola Oyetola's board.
 */
export const SOMADE_GOALS: MonthlyGoalDefaultItem[] = [
  {
    category: 'Fitness',
    title: 'Push ups (35-35-35)',
    targetLabel: '5 times weekly',
    cadence: 'weekly_5',
  },
  {
    category: 'Fitness',
    title: 'Squats (20-20-20)',
    targetLabel: '5 times weekly',
    cadence: 'weekly_5',
  },
  {
    category: 'Fitness',
    title: 'Situps (20-20-20)',
    targetLabel: '5 times weekly',
    cadence: 'weekly_5',
  },
  {
    category: 'Learning',
    title: 'Read 2 books',
    targetLabel: '2 books this month',
    cadence: 'monthly_count',
    targetCount: 2,
  },
  {
    category: 'Learning',
    title: 'Read 2 chapters of the Bible',
    targetLabel: '2 chapters daily',
    cadence: 'daily',
  },
  {
    category: 'Financial Discipline',
    title: 'Reduce impulse spending',
    targetLabel: 'Daily',
    cadence: 'daily',
  },
  {
    category: 'Financial Discipline',
    title: 'Check weekly spending',
    targetLabel: '4 times this month',
    cadence: 'weekly_1',
    targetCount: 4,
  },
  {
    category: 'Faith',
    title: 'Pray 1 hour daily',
    targetLabel: '1 hour daily',
    cadence: 'daily',
  },
]

export function getDefaultTargetCount(cadence: MonthlyGoalCadence, monthKey: string) {
  const days = getDaysInMonth(monthKey)
  switch (cadence) {
    case 'daily':
      return days
    case 'weekly_5':
      return 20
    case 'weekly_1':
      return 4
    case 'monthly_count':
      return 20
  }
}

export function resolveDefaultTargetCount(
  item: MonthlyGoalDefaultItem,
  monthKey: string,
) {
  return item.targetCount ?? getDefaultTargetCount(item.cadence, monthKey)
}
