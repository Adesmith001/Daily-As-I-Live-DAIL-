import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

export function HistoryChart({
  data,
  selectedDate,
  onSelectDate,
  title = 'Daily score chart',
}: {
  data: Array<{ date: string; label: string; score: number | null }>
  selectedDate?: string
  onSelectDate?: (date: string) => void
  title?: string
}) {
  return (
    <section className="section-block">
      <div className="mb-4 flex items-end justify-between gap-2">
        <div>
          <p className="section-kicker">Trends</p>
          <h3 className="mt-1 text-xl font-bold tracking-[-0.02em]">{title}</h3>
        </div>
        <span className="text-xs text-muted-foreground">0 – 10 scale</span>
      </div>
      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              minTickGap={16}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
            />
            <YAxis
              domain={[0, 10]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.04)' }}
              contentStyle={{
                borderRadius: 14,
                border: '1px solid rgba(255,255,255,0.12)',
                background: 'hsl(var(--card))',
                color: 'hsl(var(--foreground))',
                boxShadow: '0 16px 32px -12px rgba(0,0,0,0.8)',
              }}
            />
            <Bar dataKey="score" radius={[8, 8, 2, 2]} maxBarSize={22}>
              {data.map((entry) => (
                <Cell
                  key={entry.date}
                  cursor={onSelectDate ? 'pointer' : 'default'}
                  fill={
                    entry.date === selectedDate
                      ? 'hsl(var(--ring-goals))'
                      : 'hsl(var(--ring-move))'
                  }
                  fillOpacity={entry.score === null ? 0.12 : 0.92}
                  onClick={() => onSelectDate?.(entry.date)}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
