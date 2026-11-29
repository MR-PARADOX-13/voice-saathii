import { Card, CardContent } from '@/components/ui/card'
import { formatMoney } from '@/lib/format'
import type { DashboardSummary } from '@/types'

function StatTile({ label, value, tone }: { label: string; value: string; tone?: 'danger' | 'default' }) {
  return (
    <Card className="shadow-soft">
      <CardContent className="flex flex-col gap-1 py-3">
        <span className="text-xs text-ink-muted">{label}</span>
        <span className={`text-xl font-semibold tabular-nums ${tone === 'danger' ? 'text-destructive' : ''}`}>
          {value}
        </span>
      </CardContent>
    </Card>
  )
}

export function StatsGrid({ summary }: { summary: DashboardSummary }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <StatTile label="Aaj ki bikri" value={formatMoney(summary.sales_total)} />
      <StatTile label="Aaj ka kharcha" value={formatMoney(summary.expenses_total)} />
      <StatTile
        label="Aaj ka munafa"
        value={formatMoney(summary.profit)}
        tone={summary.profit < 0 ? 'danger' : 'default'}
      />
      <StatTile label="Udhaar baaki" value={formatMoney(summary.udhaar_outstanding)} />
    </div>
  )
}
