import { useOutletContext } from 'react-router-dom'
import { Receipt } from '@phosphor-icons/react'
import type { ShellContext } from '@/components/AppLayout'
import { useAuth } from '@/hooks/useAuth'
import { BillTotal } from '@/features/bill/BillTotal'
import { LedgerRow } from '@/features/bill/LedgerRow'
import { PaymentButtons } from '@/features/bill/PaymentButtons'
import { useBillStore } from '@/stores/billStore'

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

export function Bill() {
  const { shop } = useAuth()
  const { trySettle } = useOutletContext<ShellContext>()
  const lines = useBillStore((s) => s.lines)
  const updateQty = useBillStore((s) => s.updateQty)
  const removeLine = useBillStore((s) => s.removeLine)
  const total = round2(lines.reduce((sum, l) => sum + l.total, 0))

  return (
    <div className="flex flex-col gap-4 pt-4">
      <h1 className="sr-only">Bill</h1>

      {lines.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-(--radius-panel) border border-dashed border-rule py-12 text-center">
          <Receipt size={32} weight="bold" className="text-text-muted" />
          <p className="text-body text-text-secondary">Start a bill</p>
          <p className="text-caption text-text-muted">Type or dictate items below.</p>
        </div>
      ) : (
        <div className="flex flex-col rounded-(--radius-panel) border border-rule px-3">
          {lines.map((line, i) => (
            <LedgerRow
              key={line.id}
              index={i + 1}
              line={line}
              onQtyChange={(qty) => updateQty(line.id, qty)}
              onRemove={() => removeLine(line.id)}
            />
          ))}
        </div>
      )}

      <BillTotal total={total} />
      <PaymentButtons total={total} shopName={shop?.name ?? 'Shop'} onSettle={trySettle} />
    </div>
  )
}
