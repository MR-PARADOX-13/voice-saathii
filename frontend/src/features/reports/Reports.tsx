import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { CheckCircle, HandCoins, Handshake, Wallet } from '@phosphor-icons/react'
import type { ShellContext } from '@/components/AppLayout'
import { Amount, formatAmount } from '@/components/Amount'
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

const STAT_CARD = {
  sales: { bg: 'bg-received-card', icon: CheckCircle },
  expenses: { bg: 'bg-owed-card', icon: Wallet },
  creditGiven: { bg: 'bg-credit-given-card', icon: HandCoins },
  creditReceived: { bg: 'bg-credit-received-card', icon: Handshake },
} as const

function Stat({ label, value, kind }: { label: string; value: number; kind: keyof typeof STAT_CARD }) {
  const { bg, icon: Icon } = STAT_CARD[kind]
  return (
    <div className={`relative flex items-center justify-between gap-2 overflow-hidden rounded-(--radius-panel) p-4 text-white shadow-[var(--shadow-card)] ${bg}`}>
      <span className="pointer-events-none absolute inset-0 bg-linear-to-br from-white/15 to-black/15" aria-hidden />
      <div className="relative flex min-w-0 flex-col">
        <span className="text-label font-medium">{label}</span>
        <span className="amount text-title font-bold tabular-nums">{formatAmount(value)}</span>
      </div>
      <Icon size={36} weight="fill" className="relative shrink-0 opacity-80" />
    </div>
  )
}

export function Reports() {
  const { ready, refreshKey } = useOutletContext<ShellContext>()
  const [range, setRange] = useState<RangeValue>('today')
  const days = RANGES.find((r) => r.value === range)!.days
  const { rows, modesByDay, loading } = useReports(ready, days, refreshKey)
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
    <div className="flex flex-col gap-4 pb-2">
      <div className="flex gap-2">
        {RANGES.map((r) => (
          <Chip key={r.value} selected={range === r.value} onClick={() => setRange(r.value)}>
            {r.label}
          </Chip>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Sales" value={totals.sales} kind="sales" />
            <Stat label="Expenses" value={totals.expenses} kind="expenses" />
            <Stat label="Credit given" value={totals.creditGiven} kind="creditGiven" />
            <Stat label="Credit received" value={totals.creditReceived} kind="creditReceived" />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-(--radius-panel) border border-rule bg-surface p-4 shadow-[var(--shadow-card)]">
            <h2 className="pb-3 text-body font-medium text-text">Sales vs credit</h2>
            <BarChart
              data={chartData}
              series={[
                { key: 'sales', label: 'Sales', color: 'var(--color-action)' },
                { key: 'given', label: 'Credit given', color: 'var(--color-received)' },
                { key: 'received', label: 'Credit received', color: 'var(--color-credit-received)' },
              ]}
            />
          </div>

          <div className="rounded-(--radius-panel) border border-rule bg-surface p-4 shadow-[var(--shadow-card)]">
            <h2 className="pb-3 text-body font-medium text-text">Cash vs UPI{range === 'today' ? ' (today)' : ''}</h2>
            <BarChart
              data={rows.map((r) => ({
                label: r.date.slice(5),
                values: modesByDay[r.date] ?? { cash: 0, upi: 0, udhaar: 0 },
              }))}
              series={[
                { key: 'cash', label: 'Cash', color: 'var(--color-action)' },
                { key: 'upi', label: 'UPI', color: 'var(--color-owed)' },
                { key: 'udhaar', label: 'Udhaar', color: 'var(--color-credit-received)' },
              ]}
            />
          </div>
          </div>

          {range === 'today' && summary && (

              <div className="rounded-(--radius-panel) border border-rule bg-surface p-4 shadow-[var(--shadow-card)]">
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
          )}
        </>
      )}
    </div>
  )
}
