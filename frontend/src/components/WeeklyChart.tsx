import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatMoney } from '@/lib/format'
import type { DayPoint } from '@/types'

export function WeeklyChart({ data }: { data: DayPoint[] }) {
  const chartData = data.map((d) => ({
    ...d,
    label: d.date.slice(5),
  }))

  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-ink-muted">Last 7 days</CardTitle>
      </CardHeader>
      <CardContent className="h-48 pt-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
            <YAxis hide />
            <Tooltip
              formatter={(value) => formatMoney(Number(value ?? 0))}
              contentStyle={{
                background: 'var(--popover)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                fontSize: 12,
              }}
            />
            <Bar dataKey="sales" name="Bikri" fill="var(--primary)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="expenses" name="Kharcha" fill="var(--color-accent-warm)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
