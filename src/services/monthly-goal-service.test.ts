import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getCurrentMonthKey } from '@/lib/date'
import {
  OLUWATENIOLA_ALL_GOALS,
  OLUWATENIOLA_OYETOLA_GOALS,
  SOMADE_GOALS,
} from '@/lib/monthly-goal-defaults'
import type { MonthlyGoalDocument } from '@/types/models'

const firestore = vi.hoisted(() => {
  const batchSet = vi.fn()
  const batchCommit = vi.fn()

  return {
    batchCommit,
    batchSet,
    getDocs: vi.fn(),
    doc: vi.fn(
      (_database: unknown, _collectionName: string, id: string) => ({ id }),
    ),
    writeBatch: vi.fn(() => ({ set: batchSet, commit: batchCommit })),
  }
})

vi.mock('@/lib/firebase', () => ({ db: {} }))
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(() => ({})),
  deleteDoc: vi.fn(),
  doc: firestore.doc,
  getDocs: firestore.getDocs,
  onSnapshot: vi.fn(),
  query: vi.fn(() => ({})),
  serverTimestamp: vi.fn(() => 'server-timestamp'),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  where: vi.fn(),
  writeBatch: firestore.writeBatch,
}))

import {
  ensureOluwateniolaOyetolaGoals,
  ensureSomadeToluwaniGoals,
} from '@/services/monthly-goal-service'

describe('owner-scoped default goal seeding', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    firestore.getDocs.mockResolvedValue({ docs: [] })
    firestore.batchCommit.mockResolvedValue(undefined)
  })

  it('creates eight Somade goals once with deterministic owner-scoped IDs', async () => {
    const monthKey = getCurrentMonthKey()
    const params = {
      uid: 'somade-uid',
      displayName: 'Somade Toluwani',
      monthKey,
    }

    await expect(ensureSomadeToluwaniGoals(params)).resolves.toBe(8)
    expect(firestore.batchSet).toHaveBeenCalledTimes(8)
    expect(firestore.batchCommit).toHaveBeenCalledTimes(1)

    const documents = firestore.batchSet.mock.calls.map(
      ([, document]) => document as MonthlyGoalDocument,
    )
    expect(documents.map((goal) => goal.title)).toEqual(
      SOMADE_GOALS.map((goal) => goal.title),
    )
    expect(documents.map((goal) => goal.id)).toEqual(
      SOMADE_GOALS.map((_, index) => `${params.uid}_${monthKey}_somade_${index}`),
    )
    expect(
      documents.every(
        (goal) => goal.userId === params.uid && goal.board === 'personal',
      ),
    ).toBe(true)

    firestore.getDocs.mockResolvedValue({
      docs: documents.map((document) => ({ data: () => document })),
    })
    firestore.batchSet.mockClear()
    firestore.batchCommit.mockClear()

    await expect(ensureSomadeToluwaniGoals(params)).resolves.toBe(0)
    expect(firestore.batchSet).not.toHaveBeenCalled()
    expect(firestore.batchCommit).not.toHaveBeenCalled()
  })

  it('does not seed Somade goals for another owner or board', async () => {
    const monthKey = getCurrentMonthKey()

    await expect(
      ensureSomadeToluwaniGoals({
        uid: 'other-uid',
        displayName: 'Oluwateniola Oyetola',
        monthKey,
      }),
    ).resolves.toBe(0)
    await expect(
      ensureOluwateniolaOyetolaGoals({
        uid: 'somade-uid',
        displayName: 'Somade Toluwani',
        monthKey,
      }),
    ).resolves.toBe(0)

    expect(firestore.getDocs).not.toHaveBeenCalled()
    expect(firestore.writeBatch).not.toHaveBeenCalled()
  })

  it('keeps the original seven and restores older Oluwateniola goals on tewa', async () => {
    const monthKey = getCurrentMonthKey()
    const params = {
      uid: 'oluwateniola-uid',
      displayName: 'Oluwateniola Oyetola',
      monthKey,
    }

    await expect(ensureOluwateniolaOyetolaGoals(params)).resolves.toBe(11)
    const documents = firestore.batchSet.mock.calls.map(
      ([, document]) => document as MonthlyGoalDocument,
    )
    expect(documents.map((goal) => goal.title)).toEqual(
      OLUWATENIOLA_ALL_GOALS.map((goal) => goal.title),
    )
    expect(documents.slice(0, 7).map((goal) => goal.title)).toEqual(
      OLUWATENIOLA_OYETOLA_GOALS.map((goal) => goal.title),
    )
    expect(documents.map((goal) => goal.id)).toEqual(
      OLUWATENIOLA_ALL_GOALS.map(
        (_, index) => `${params.uid}_${monthKey}_oluwateniola_${index}`,
      ),
    )
    expect(documents.every((goal) => goal.board === 'tewa')).toBe(true)

    firestore.getDocs.mockResolvedValue({
      docs: documents.map((document) => ({ data: () => document })),
    })
    firestore.batchSet.mockClear()
    firestore.batchCommit.mockClear()

    await expect(ensureOluwateniolaOyetolaGoals(params)).resolves.toBe(0)
    expect(firestore.batchSet).not.toHaveBeenCalled()
    expect(firestore.batchCommit).not.toHaveBeenCalled()
  })
})
