import { Minus, Plus, X } from '@phosphor-icons/react'
import { Amount } from '@/components/Amount'
import { IconButton } from '@/components/IconButton'
import { ItemIcon } from '@/components/ItemIcon'
import type { BillLine } from '@/types/bill'

const STEP = 'flex w-12 items-center justify-center bg-surface text-text transition-colors hover:bg-warning-soft'

function QtyStepper({ qty, onChange }: { qty: number; onChange: (qty: number) => void }) {
  return (
    <div className="flex h-13 shrink-0 overflow-hidden rounded-(--radius-control) border-[1.5px] border-accent-orange/60">
      <button type="button" aria-label="Decrease quantity" className={STEP} onClick={() => onChange(qty - 1)}>
        <Minus size={18} weight="bold" />
      </button>
      <span className="flex w-12 items-center justify-center border-x border-accent-orange/40 bg-warning-soft text-heading font-medium tabular-nums">
        {qty}
      </span>
      <button type="button" aria-label="Increase quantity" className={STEP} onClick={() => onChange(qty + 1)}>
        <Plus size={18} weight="bold" />
      </button>
    </div>
  )
}

export function LedgerRow({
  index,
  line,
  onQtyChange,
  onRemove,
}: {
  index: number
  line: BillLine
  onQtyChange: (qty: number) => void
  onRemove: () => void
}) {
  return (
    <div className="flex items-center gap-3 rounded-(--radius-panel) border border-rule bg-surface px-4 py-5 shadow-[var(--shadow-elevated)] sm:gap-5 sm:px-5">
      <span className="w-5 shrink-0 text-heading text-text tabular-nums">{index}</span>
      <ItemIcon category={line.category} size={48} className="shrink-0 text-text-secondary" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-title font-medium capitalize">{line.itemName}</span>
        {line.unit && (
          <span className="text-body text-text-secondary">
            {line.unitPrice != null ? `${line.unit} • ₹${line.unitPrice}/unit` : line.unit}
          </span>
        )}
      </div>
      <QtyStepper qty={line.qty} onChange={onQtyChange} />
      <Amount value={line.total} className="w-20 shrink-0 text-right text-title font-bold" />
      <IconButton label={`Remove ${line.itemName}`} variant="ghost" className="size-11 bg-warning-soft" onClick={onRemove}>
        <X size={20} weight="bold" />
      </IconButton>
    </div>
  )
}
