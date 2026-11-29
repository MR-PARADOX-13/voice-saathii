import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import type { ShellContext } from '@/components/AppLayout'
import { Amount } from '@/components/Amount'
import { BarChart } from '@/components/BarChart'
import { Chip } from '@/components/Chip'
import { Skeleton } from '@/components/Skeleton'
import { useDashboard } from '@/hooks/useDashboard'
import { useReports } from '@/hooks/useReports'

const RANGES = [
  { value: 'today', label: 'Today', days: 1 },
  { value: 'week', label: 'Week', days: 7 },
  { value: 'month', label: 'Month', days: 30 },
] as const

type RangeValue = (typeof RANGES)[number]['value']

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'owed' | 'received' }) {
  return (
    <div className="flex flex-col gap-1 rounded-(--radius-panel) border border-rule p-3">
      <span className="text-caption text-text-muted">{label}</span>
      <Amount value={value} tone={tone} className="text-heading" />
    </div>
  )
}

export function Reports() {
  const { ready, refreshKey } = useOutletContext<ShellContext>()
  const [range, setRange] = useState<RangeValue>('today')
  const days = RANGES.find((r) => r.value === range)!.days
  const { rows, loading } = useReports(ready, days, refreshKey)
  const { summary } = useDashboard(ready, refreshKey)

  const totals = rows.reduce(
    (acc, r) => ({
      sales: acc.sales + r.sales,
      expenses: acc.expenses + r.expenses,
      creditGiven: acc.creditGiven + r.credit_given,
      creditReceived: acc.creditReceived + r.credit_received,
    }),
    { sales: 0, expenses: 0, creditGiven: 0, creditReceived: 0 },
  )

  const chartData = rows.map((r) => ({
    label: r.date.slice(5),
    values: { sales: r.sales, given: r.credit_given, received: r.credit_received },
  }))

  return (
    <div className="flex flex-col gap-4 pt-4">
      <h1 className="text-title font-medium">Reports</h1>

      <div className="flex gap-2">
        {RANGES.map((r) => (
          <Chip key={r.value} selected={range === r.value} onClick={() => setRange(r.value)}>
            {r.label}
          </Chip>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Sales" value={totals.sales} />
            <Stat label="Expenses" value={totals.expenses} />
            <Stat label="Credit given" value={totals.creditGiven} tone="owed" />
            <Stat label="Credit received" value={totals.creditReceived} tone="received" />
          </div>

          <div className="rounded-(--radius-panel) border border-rule p-4">
            <h2 className="pb-3 text-label font-medium text-text-secondary">Sales vs credit</h2>
            <BarChart
              data={chartData}
              series={[
                { key: 'sales', label: 'Sales', color: 'var(--color-action)' },
                { key: 'given', label: 'Credit given', color: 'var(--color-owed)' },
                { key: 'received', label: 'Credit received', color: 'var(--color-received)' },
              ]}
            />
          </div>

          {range === 'today' && summary && (
            <>
              <div className="rounded-(--radius-panel) border border-rule p-4">
                <h2 className="pb-3 text-label font-medium text-text-secondary">Cash vs UPI (today)</h2>
                <BarChart
                  data={[
                    {
                      label: 'Today',
                      values: {
                        cash: summary.sales_by_payment_mode.cash ?? 0,
                        upi: summary.sales_by_payment_mode.upi ?? 0,
                        udhaar: summary.sales_by_payment_mode.udhaar ?? 0,
                      },
                    },
                  ]}
                  series={[
                    { key: 'cash', label: 'Cash', color: 'var(--color-action)' },
                    { key: 'upi', label: 'UPI', color: 'var(--color-link)' },
                    { key: 'udhaar', label: 'Udhaar', color: 'var(--color-owed)' },
                  ]}
                />
              </div>

              <div className="rounded-(--radius-panel) border border-rule p-4">
                <h2 className="pb-2 text-label font-medium text-text-secondary">Top items (today)</h2>
                {summary.top_items.length === 0 ? (
                  <p className="text-caption text-text-muted">No sales yet today.</p>
                ) : (
                  <div className="flex flex-col">
                    {summary.top_items.map((item) => (
                      <div key={item.item_name} className="flex items-center justify-between border-b border-rule py-2 text-label capitalize last:border-0">
                        <span>{item.item_name}</span>
                        <Amount value={item.total} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
