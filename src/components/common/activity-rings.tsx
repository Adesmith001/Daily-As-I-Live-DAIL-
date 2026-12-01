import { cn } from '@/lib/utils'

export interface RingMetric {
  id: string
  progress: number // 0 to 1
  color: string
}

const DEFAULT_RING_COLORS = [
  'hsl(var(--ring-move, 344 96% 54%))',
  'hsl(var(--ring-goals, 79 100% 48%))',
  'hsl(var(--ring-tewa, 190 100% 50%))',
]

export function ActivityRings({
  rings,
  size = 136,
  strokeWidth = 12,
  gap = 4,
  className,
}: {
  rings: Array<{ id: string; progress: number; color?: string }>
  size?: number
  strokeWidth?: number
  gap?: number
  className?: string
}) {
  const center = size / 2

  return (
    <svg
      aria-label="Activity rings"
      className={cn('shrink-0 -rotate-90', className)}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      width={size}
    >
      {rings.map((ring, index) => {
        const radius = Math.max(
          4,
          center - strokeWidth / 2 - index * (strokeWidth + gap),
        )
        const circumference = 2 * Math.PI * radius
        const clamped = Math.max(0, Math.min(1, ring.progress))
        const dashOffset = circumference * (1 - clamped)
        const strokeColor =
          ring.color ?? DEFAULT_RING_COLORS[index % DEFAULT_RING_COLORS.length]

        return (
          <g key={ring.id}>
            <circle
              cx={center}
              cy={center}
              fill="none"
              r={radius}
              stroke={strokeColor}
              strokeOpacity={0.18}
              strokeWidth={strokeWidth}
            />
            <circle
              className="transition-all duration-700 ease-out"
              cx={center}
              cy={center}
              fill="none"
              r={radius}
              stroke={strokeColor}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              strokeWidth={strokeWidth}
            />
          </g>
        )
      })}
    </svg>
  )
}

export function MiniActivityRing({
  outerProgress,
  innerProgress,
  size = 24,
  className,
}: {
  outerProgress: number
  innerProgress?: number
  size?: number
  className?: string
}) {
  const rings = [
    {
      id: 'outer',
      progress: outerProgress,
      color: 'hsl(var(--ring-move, 344 96% 54%))',
    },
    ...(innerProgress !== undefined
      ? [
          {
            id: 'inner',
            progress: innerProgress,
            color: 'hsl(var(--ring-goals, 79 100% 48%))',
          },
        ]
      : []),
  ]

  return (
    <ActivityRings
      className={className}
      gap={1.5}
      rings={rings}
      size={size}
      strokeWidth={innerProgress !== undefined ? 3.2 : 3.6}
    />
  )
}
