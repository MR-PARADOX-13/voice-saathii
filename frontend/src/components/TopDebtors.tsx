import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatMoney } from '@/lib/format'
import type { Debtor } from '@/types'

export function TopDebtors({ debtors }: { debtors: Debtor[] }) {
  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-ink-muted">Top debtors</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 pt-0">
        {debtors.length === 0 && <p className="text-sm text-ink-muted">Koi udhaar baaki nahi</p>}
        {debtors.map((d) => (
          <div key={d.name} className="flex items-center justify-between border-b border-border py-1.5 text-sm last:border-0">
            <span>{d.name}</span>
            <span className="tabular-nums font-medium">{formatMoney(d.balance)}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
