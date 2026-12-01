import { getDaysInMonth } from '@/lib/date'
import type { MonthlyGoalCadence } from '@/types/models'

export interface MonthlyGoalTemplateItem {
  category: string
  title: string
  targetLabel: string
  cadence: MonthlyGoalCadence
  /**
   * If omitted, defaults to daysInMonth for daily, 20 for weekly_5, 4 for weekly_1.
   */
  targetCount?: number
}

export interface MonthlyGoalTemplate {
  id: 'tolu' | 'teniola'
  name: string
  personLabel: string
  subtitle: string
  items: MonthlyGoalTemplateItem[]
}

export const MONTHLY_GOAL_TEMPLATES: MonthlyGoalTemplate[] = [
  {
    id: 'tolu',
    name: "Tolu's December Goals",
    personLabel: 'Tolu',
    subtitle: 'Physical (5x weekly), Mind, and Financial Discipline.',
    items: [
      {
        category: 'Physical',
        title: 'Pushup: 100 (35-35-30)',
        targetLabel: '5x weekly',
        cadence: 'weekly_5',
        targetCount: 20,
      },
      {
        category: 'Physical',
        title: 'Situp: 60 (20-20-20)',
        targetLabel: '5x weekly',
        cadence: 'weekly_5',
        targetCount: 20,
      },
      {
        category: 'Physical',
        title: 'Squats: 60 (20-20-20)',
        targetLabel: '5x weekly',
        cadence: 'weekly_5',
        targetCount: 20,
      },
      {
        category: 'Physical',
        title: 'Planks: 3 mins (1-1-1)',
        targetLabel: '5x weekly',
        cadence: 'weekly_5',
        targetCount: 20,
      },
      {
        category: 'Physical',
        title: 'Drink adequate water',
        targetLabel: 'Daily',
        cadence: 'daily',
      },
      {
        category: 'Mind',
        title: 'Read 2 books',
        targetLabel: '2 books this month',
        cadence: 'monthly_count',
        targetCount: 20,
      },
      {
        category: 'Mind',
        title: 'Read 2 chapters of the bible',
        targetLabel: 'Daily (2 chapters)',
        cadence: 'daily',
      },
      {
        category: 'Mind',
        title: 'Journal each day',
        targetLabel: 'Daily',
        cadence: 'daily',
      },
      {
        category: 'Mind',
        title: 'Limit IG to 1 hour max',
        targetLabel: 'Daily (1 hr max)',
        cadence: 'daily',
      },
      {
        category: 'Financial Discipline',
        title: 'Track daily expenses',
        targetLabel: 'Daily',
        cadence: 'daily',
      },
      {
        category: 'Financial Discipline',
        title: 'Avoid impulsive purchases',
        targetLabel: 'Daily',
        cadence: 'daily',
      },
      {
        category: 'Financial Discipline',
        title: 'Review finances weekly',
        targetLabel: 'Weekly (4x / month)',
        cadence: 'weekly_1',
        targetCount: 4,
      },
    ],
  },
  {
    id: 'teniola',
    name: "Teniola / Tewa's December Goals",
    personLabel: 'Teniola / Tewa',
    subtitle: 'Reading, 5x weekly exercise, meal timing, portion control, and 5 bible chapters daily.',
    items: [
      {
        category: 'December Goals',
        title: 'Read 2 books',
        targetLabel: '2 books this month',
        cadence: 'monthly_count',
        targetCount: 20,
      },
      {
        category: 'December Goals',
        title: 'Exercise at least 5 times a week',
        targetLabel: '5x weekly',
        cadence: 'weekly_5',
        targetCount: 20,
      },
      {
        category: 'December Goals',
        title: 'Do not eat heavy meals past 7pm',
        targetLabel: 'Daily (before 7pm)',
        cadence: 'daily',
      },
      {
        category: 'December Goals',
        title: 'Portion controls',
        targetLabel: 'Daily',
        cadence: 'daily',
      },
      {
        category: 'December Goals',
        title: 'Read at least 5 chapters of the bible daily',
        targetLabel: 'Daily (5 chapters)',
        cadence: 'daily',
      },
    ],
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

export function resolveTemplateTargetCount(item: MonthlyGoalTemplateItem, monthKey: string) {
  return item.targetCount ?? getDefaultTargetCount(item.cadence, monthKey)
}
