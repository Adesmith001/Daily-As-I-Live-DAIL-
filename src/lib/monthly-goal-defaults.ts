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

export function isOluwateniolaOyetola(displayName: string) {
  const normalized = displayName.trim().toLowerCase().replace(/\s+/g, ' ')
  return OLUWATENIOLA_OYETOLA_NAMES.includes(
    normalized as (typeof OLUWATENIOLA_OYETOLA_NAMES)[number],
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
