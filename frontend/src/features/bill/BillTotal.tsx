import { formatAmount } from '@/components/Amount'

export function BillTotal({ total }: { total: number }) {
  return (
    <div className="flex items-center justify-between rounded-(--radius-control) border-[1.5px] border-text px-4 py-3">
      <span className="text-label text-text-secondary">Total</span>
      <span className="amount text-display font-semibold">{formatAmount(total)}</span>
    </div>
  )
}
