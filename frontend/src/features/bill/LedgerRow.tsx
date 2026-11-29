import { Minus, Plus, X } from '@phosphor-icons/react'
import { Amount } from '@/components/Amount'
import { IconButton } from '@/components/IconButton'
import { ItemIcon } from '@/components/ItemIcon'
import type { BillLine } from '@/types/bill'

function QtyStepper({ qty, onChange }: { qty: number; onChange: (qty: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      <IconButton label="Decrease quantity" variant="secondary" className="size-8" onClick={() => onChange(qty - 1)}>
        <Minus size={14} weight="bold" />
      </IconButton>
      <span className="w-8 text-center text-label tabular-nums">{qty}</span>
      <IconButton label="Increase quantity" variant="secondary" className="size-8" onClick={() => onChange(qty + 1)}>
        <Plus size={14} weight="bold" />
      </IconButton>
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
    <div className="flex items-center gap-3 border-b border-rule py-3 last:border-0">
      <span className="w-5 shrink-0 text-right text-caption text-text-muted tabular-nums">{index}</span>
      <ItemIcon category={line.category} size={26} className="shrink-0 text-text-secondary" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body capitalize">{line.itemName}</span>
        {line.unit && (
          <span className="text-caption text-text-muted">
            {line.unitPrice != null ? `${line.unit} · ₹${line.unitPrice}/unit` : line.unit}
          </span>
        )}
      </div>
      <QtyStepper qty={line.qty} onChange={onQtyChange} />
      <Amount value={line.total} className="w-20 shrink-0 text-right" />
      <IconButton label={`Remove ${line.itemName}`} variant="ghost" onClick={onRemove}>
        <X size={16} weight="bold" />
      </IconButton>
    </div>
  )
}
