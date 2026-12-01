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
          <p className="section-kicker">Chart</p>
          <h3 className="mt-1 text-2xl">{title}</h3>
        </div>
        <span className="text-xs text-muted-foreground">0 – 10 scale</span>
      </div>
      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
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
              cursor={{ fill: 'hsl(var(--muted) / 0.5)' }}
              contentStyle={{
                borderRadius: 14,
                border: '1px solid hsl(var(--border))',
                background: 'hsl(var(--card))',
                boxShadow: '0 16px 24px -22px hsl(var(--shadow) / 0.26)',
              }}
            />
            <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={24}>
              {data.map((entry) => (
                <Cell
                  key={entry.date}
                  cursor={onSelectDate ? 'pointer' : 'default'}
                  fill={
                    entry.date === selectedDate
                      ? 'hsl(var(--foreground))'
                      : 'hsl(var(--primary))'
                  }
                  fillOpacity={entry.score === null ? 0.15 : 0.9}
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
