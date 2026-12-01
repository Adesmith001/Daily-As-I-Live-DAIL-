export function MetricCard({
  label,
  value,
  helper,
  accentColor,
}: {
  label: string
  value: string
  helper: string
  accentColor?: string
}) {
  return (
    <div className="stat-block flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="section-kicker">{label}</p>
        {accentColor ? (
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
        ) : null}
      </div>
      <p className="tabular-nums text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-3xl">
        {value}
      </p>
      <p className="text-xs leading-5 text-muted-foreground">{helper}</p>
    </div>
  )
}
