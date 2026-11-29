import { formatAmount } from '@/components/Amount'

const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

export function BillTotal({ total, itemCount }: { total: number; itemCount: number }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-(--radius-panel) border border-t-4 border-rule border-t-owed bg-warning-soft px-6 py-5">
      <span className="text-title font-medium text-text">Total</span>
      <div className="flex flex-col items-end">
        {itemCount > 0 && (
          <span className="text-title italic text-text-secondary">
            {WORDS[itemCount] ?? itemCount} Item{itemCount === 1 ? '' : 's'} Added
          </span>
        )}
        <span className="amount text-display leading-tight font-bold">{formatAmount(total)}</span>
      </div>
    </div>
  )
}
