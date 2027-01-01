import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { getDefaultTargetCount } from '@/lib/monthly-goal-defaults'
import type {
  MonthlyGoalBoard,
  MonthlyGoalCadence,
  MonthlyGoalDocument,
  MonthlyGoalFormValues,
} from '@/types/models'

const CATEGORY_SUGGESTIONS = [
  'Physical',
  'Mind',
  'Learning',
  'Financial Discipline',
  'Faith',
  'Nutrition',
  'Fitness',
  'Recovery',
]

const CADENCE_LABELS: Record<MonthlyGoalCadence, string> = {
  daily: 'Daily',
  weekly_5: '5x weekly',
  weekly_1: 'Weekly',
  monthly_count: 'Monthly target',
}

export function MonthlyGoalFormDialog({
  open,
  onOpenChange,
  onSubmit,
  goal,
  board,
  monthKey,
  isSaving,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: MonthlyGoalFormValues) => Promise<void>
  goal?: MonthlyGoalDocument | null
  board: MonthlyGoalBoard
  monthKey: string
  isSaving: boolean
}) {
  const [values, setValues] = useState<MonthlyGoalFormValues>(() =>
    goal
      ? {
          board: goal.board,
          monthKey: goal.monthKey,
          category: goal.category,
          title: goal.title,
          targetLabel: goal.targetLabel,
          cadence: goal.cadence,
          targetCount: goal.targetCount,
          isActive: goal.isActive,
        }
      : {
          board,
          monthKey,
          category: board === 'tewa' ? 'Faith' : 'Physical',
          title: '',
          targetLabel: 'Daily',
          cadence: 'daily',
          targetCount: getDefaultTargetCount('daily', monthKey),
          isActive: true,
        },
  )
  const [error, setError] = useState('')

  function handleCadenceChange(cadence: MonthlyGoalCadence) {
    setValues((current) => ({
      ...current,
      cadence,
      targetLabel: CADENCE_LABELS[cadence],
      targetCount: getDefaultTargetCount(cadence, monthKey),
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!values.title.trim()) {
      setError('Goal title is required.')
      return
    }

    if (!values.category.trim()) {
      setError('Category is required.')
      return
    }

    if (values.targetCount < 1 || values.targetCount > 365) {
      setError('Monthly check-in target must be between 1 and 365.')
      return
    }

    setError('')
    await onSubmit(values)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {goal
              ? 'Edit monthly goal'
              : board === 'tewa'
                ? "Add to Oluwateniola's monthly goals"
                : 'New monthly goal'}
          </DialogTitle>
          <DialogDescription>
            Customize your monthly goal and track check-ins every day.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="goal-title">Goal</Label>
            <Input
              id="goal-title"
              maxLength={240}
              placeholder="e.g. Read 2 chapters of the bible"
              value={values.title}
              onChange={(event) =>
                setValues((current) => ({ ...current, title: event.target.value }))
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="goal-category">Category</Label>
            <Input
              id="goal-category"
              maxLength={80}
              placeholder="Faith, Learning, Fitness, Nutrition..."
              value={values.category}
              onChange={(event) =>
                setValues((current) => ({ ...current, category: event.target.value }))
              }
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {CATEGORY_SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[0.7rem] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  type="button"
                  onClick={() =>
                    setValues((current) => ({ ...current, category: suggestion }))
                  }
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="goal-cadence">Cadence</Label>
              <Select
                value={values.cadence}
                onValueChange={(value) => handleCadenceChange(value as MonthlyGoalCadence)}
              >
                <SelectTrigger id="goal-cadence">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly_5">5x weekly</SelectItem>
                  <SelectItem value="weekly_1">Weekly</SelectItem>
                  <SelectItem value="monthly_count">Monthly target</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="goal-target-count">Monthly target count</Label>
              <Input
                id="goal-target-count"
                max={365}
                min={1}
                type="number"
                value={values.targetCount}
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    targetCount: Number(event.target.value) || 1,
                  }))
                }
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="goal-target-label">Target note</Label>
            <Input
              id="goal-target-label"
              maxLength={80}
              placeholder="e.g. 5x weekly, 35-35-30, 1 hr max"
              value={values.targetLabel}
              onChange={(event) =>
                setValues((current) => ({ ...current, targetLabel: event.target.value }))
              }
            />
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-border bg-muted/40 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-foreground">Active goal</p>
              <p className="text-xs text-muted-foreground">
                Active goals appear in daily tracking and accountability views.
              </p>
            </div>
            <Switch
              checked={values.isActive}
              onCheckedChange={(checked) =>
                setValues((current) => ({ ...current, isActive: checked }))
              }
            />
          </div>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button disabled={isSaving} type="submit">
              {isSaving ? 'Saving...' : goal ? 'Save changes' : 'Add goal'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
