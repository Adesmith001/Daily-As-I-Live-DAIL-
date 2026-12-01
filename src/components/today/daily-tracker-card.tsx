import { CheckCircle2, Circle, RotateCcw } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { DailyEntryDocument, TrackerDocument } from '@/types/models'

const accentClasses = [
  'tracker-rail-1',
  'tracker-rail-2',
  'tracker-rail-3',
  'tracker-rail-4',
  'tracker-rail-5',
]

export function DailyTrackerCard({
  tracker,
  entry,
  isSaving,
  onCheckboxSelect,
  onRangeSelect,
  onClear,
}: {
  tracker: TrackerDocument
  entry?: DailyEntryDocument
  isSaving: boolean
  onCheckboxSelect: (value: boolean) => Promise<void>
  onRangeSelect: (value: number) => Promise<void>
  onClear: () => Promise<void>
}) {
  const hasValue = entry?.checkboxValue !== null || entry?.rangeValue !== null
  const accentClass =
    accentClasses[tracker.displayOrder % accentClasses.length] ?? accentClasses[0]

  return (
    <Card className="relative overflow-hidden rounded-[1.35rem] transition hover:border-white/[0.14]">
      <div className={cn('absolute bottom-4 left-0 top-4 w-1 rounded-full', accentClass)} />
      <CardContent className="space-y-3.5 p-4 pl-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="break-words text-[0.95rem] font-semibold leading-snug tracking-[-0.015em]">
                {tracker.name}
              </h3>
              <Badge variant="secondary" className="text-[0.62rem]">
                {tracker.type}
              </Badge>
            </div>
            {tracker.description ? (
              <p className="break-words text-xs leading-5 text-muted-foreground">
                {tracker.description}
              </p>
            ) : null}
          </div>

          {hasValue ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Clear ${tracker.name}`}
              disabled={isSaving}
              onClick={() => void onClear()}
            >
              <RotateCcw className="size-3.5" />
            </Button>
          ) : null}
        </div>

        {tracker.type === 'checkbox' ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              className={cn(
                'flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-[0.98]',
                entry?.checkboxValue === true
                  ? 'tracker-action-active border-transparent'
                  : 'tracker-action-idle text-foreground',
              )}
              disabled={isSaving}
              onClick={() => void onCheckboxSelect(true)}
            >
              <CheckCircle2 className="size-3.5" />
              Done
            </button>
            <button
              className={cn(
                'flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition active:scale-[0.98]',
                entry?.checkboxValue === false
                  ? 'tracker-action-dark'
                  : 'tracker-action-idle text-foreground',
              )}
              disabled={isSaving}
              onClick={() => void onCheckboxSelect(false)}
            >
              <Circle className="size-3.5" />
              Not today
            </button>
          </div>
        ) : (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {Array.from({ length: 11 }, (_, index) => (
              <button
                key={index}
                className={cn(
                  'tabular-nums flex size-9 shrink-0 items-center justify-center rounded-xl border text-xs font-bold transition active:scale-95',
                  entry?.rangeValue === index
                    ? 'tracker-scale-active border-transparent'
                    : 'tracker-scale-idle text-foreground',
                )}
                disabled={isSaving}
                onClick={() => void onRangeSelect(index)}
              >
                {index}
              </button>
            ))}
          </div>
        )}

        {isSaving ? (
          <p className="text-[0.7rem] text-muted-foreground">Saving...</p>
        ) : hasValue ? (
          <p className="text-[0.7rem] text-muted-foreground">
            Logged for today. Tap again any time to revise.
          </p>
        ) : (
          <p className="text-[0.7rem] text-muted-foreground">
            Tap to log today.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
