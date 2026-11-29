import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { LowStockItem } from '@/types'

export function LowStockList({ items }: { items: LowStockItem[] }) {
  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-ink-muted">Low stock</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 pt-0">
        {items.length === 0 && <p className="text-sm text-ink-muted">Sab stock theek hai</p>}
        {items.map((item) => (
          <div key={item.name} className="flex items-center justify-between border-b border-border py-1.5 text-sm last:border-0">
            <span className="capitalize">{item.name}</span>
            <span className="tabular-nums text-ink-muted">
              {item.stock_qty} {item.unit}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
