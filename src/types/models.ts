import type { Timestamp } from 'firebase/firestore'

export type TrackerType = 'checkbox' | 'range'

export type ColorMode = 'light' | 'dark'

export type AppTheme =
  | 'Mist'
  | 'Sage'
  | 'Sky'
  | 'Peach'
  | 'Lilac'
  | 'Rose'
  | 'Sand'
  | 'Slate'
  | 'Black & White'
  | 'Black & White Light'
  | 'Black & White Dark'

export interface UserDocument {
  uid: string
  displayName: string
  email: string
  theme: AppTheme
  createdAt?: Timestamp | null
}

export interface TrackerDocument {
  id: string
  userId: string
  name: string
  sectionId?: string | null
  type: TrackerType
  description: string
  isActive: boolean
  displayOrder: number
  createdAt?: Timestamp | null
  updatedAt?: Timestamp | null
}

export interface TrackerSectionDocument {
  id: string
  userId: string
  name: string
  displayOrder: number
  createdAt?: Timestamp | null
  updatedAt?: Timestamp | null
}

export interface DailyEntryDocument {
  id: string
  userId: string
  trackerId: string
  entryDate: string
  checkboxValue: boolean | null
  rangeValue: number | null
  createdAt?: Timestamp | null
  updatedAt?: Timestamp | null
}

export interface TrackerFormValues {
  name: string
  sectionId: string
  type: TrackerType
  description: string
  isActive: boolean
}

export interface DailySummary {
  date: string
  score: number | null
  entryCount: number
  completedTrackers: number
  trackerCount: number
}

export interface WeeklySummary {
  averageScore: number | null
  bestScore: number | null
  daysLogged: number
  completionRate: number
}

export type MonthlyGoalBoard = 'personal' | 'tewa'

export type MonthlyGoalCadence = 'daily' | 'weekly_5' | 'weekly_1' | 'monthly_count'

export interface MonthlyGoalDocument {
  id: string
  userId: string
  board: MonthlyGoalBoard
  monthKey: string
  category: string
  title: string
  targetLabel: string
  cadence: MonthlyGoalCadence
  targetCount: number
  isActive: boolean
  displayOrder: number
  createdAt?: Timestamp | null
  updatedAt?: Timestamp | null
}

export interface MonthlyGoalFormValues {
  board: MonthlyGoalBoard
  monthKey: string
  category: string
  title: string
  targetLabel: string
  cadence: MonthlyGoalCadence
  targetCount: number
  isActive: boolean
}

export interface MonthlyGoalLogDocument {
  id: string
  userId: string
  goalId: string
  board: MonthlyGoalBoard
  monthKey: string
  entryDate: string
  completed: boolean
  createdAt?: Timestamp | null
  updatedAt?: Timestamp | null
}

export interface MonthlyAccountabilityGoalSummary {
  goalId: string
  category: string
  title: string
  targetLabel: string
  cadence: MonthlyGoalCadence
  targetCount: number
  completedDates: string[]
}

export interface MonthlyAccountabilityPublicDocument {
  id: string
  userId: string
  displayName: string
  monthKey: string
  board: MonthlyGoalBoard
  totalGoals: number
  completedTodayCount: number
  todayDate: string
  totalCompletionsThisMonth: number
  goals: MonthlyAccountabilityGoalSummary[]
  updatedAt?: Timestamp | null
}
