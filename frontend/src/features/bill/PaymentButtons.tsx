import { useState, type ReactNode } from 'react'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/Sheet'
import { TextField } from '@/components/TextField'
import { Button } from '@/components/Button'
import { QrDialog } from '@/features/bill/QrDialog'
import type { SettleChoice } from '@/types/bill'

const INK = { stroke: '#3a2a1c', strokeWidth: 2, strokeLinejoin: 'round' as const }

const CashIcon = (
  <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden>
    <rect x="6" y="18" width="60" height="36" rx="3" fill="#e9a044" {...INK} />
    <rect x="12" y="24" width="48" height="24" rx="2" fill="none" stroke="#9b622d" strokeWidth="2" />
    <circle cx="36" cy="36" r="8" fill="#f5c542" {...INK} />
    <path d="M18 36h4M50 36h4" stroke="#3a2a1c" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
)

const UpiIcon = (
  <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden fill="currentColor" className="text-text">
    <path d="M8 18V8h10M54 8h10v10M64 54v10H54M18 64H8V54" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    <path d="M15 15h14v14H15zM43 15h14v14H43zM15 43h14v14H15z" fill="none" stroke="currentColor" strokeWidth="3" />
    <path d="M20 20h4v4h-4zM48 20h4v4h-4zM20 48h4v4h-4zM34 15h4v6h-4zM34 26h4v4h-4zM15 34h6v4h-6zM26 34h12v4H26zM43 34h4v6h-4zM51 34h6v4h-6zM34 43h6v4h-6zM43 45h6v4h-6zM52 43h5v8h-5zM34 51h4v6h-4zM43 53h4v4h-4zM51 55h6v2h-6z" />
  </svg>
)

const CreditIcon = (
  <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden>
    <path d="M16 10h40v52H20a4 4 0 0 1-4-4V10Z" fill="#c0392b" {...INK} />
    <path d="M16 58a4 4 0 0 1 4-4h36v8" fill="#f5e6d3" {...INK} />
    <path d="M22 10v44" stroke="#8e2a1f" strokeWidth="2" />
    <rect x="28" y="18" width="20" height="12" rx="1.5" fill="#f5e6d3" {...INK} />
  </svg>
)

const SplitIcon = (
  <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden>
    <rect x="6" y="14" width="60" height="44" rx="5" fill="#6fae5f" {...INK} />
    <path d="M6 24h60v8H6z" fill="#2f7a3d" />
    <path d="M14 44h18M14 50h12" stroke="#3a2a1c" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="48" cy="46" r="5" fill="#c0392b" />
    <circle cx="55" cy="46" r="5" fill="#e9a044" fillOpacity="0.9" />
  </svg>
)

function PaymentTile({
  icon,
  tone,
  dotTone,
  label,
  onClick,
}: {
  icon: ReactNode
  tone: 'orange' | 'green'
  dotTone: 'orange' | 'green'
  label: string
  onClick: () => void
}) {
  const border = tone === 'green' ? 'border-received/70' : 'border-accent-orange/70'
  const dot = dotTone === 'green' ? 'bg-received' : 'bg-accent-orange'
  return (
    <button
      type="button"
      onClick={onClick}
      className={`tap-min relative flex h-44 flex-col items-center justify-center gap-4 rounded-(--radius-panel) border-[1.5px] bg-surface shadow-[var(--shadow-card)] transition-transform duration-(--motion-fast) hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)] active:translate-y-0 sm:h-48 ${border}`}
    >
      <span className={`absolute top-3 right-3 size-4 rounded-full ${dot}`} aria-hidden />
      {icon}
      <span className="text-title font-medium text-text">{label}</span>
    </button>
  )
}

export function PaymentButtons({
  total,
  shopName,
  onSettle,
}: {
  total: number
  shopName: string
  onSettle: (choice: SettleChoice) => void
}) {
  const [qrOpen, setQrOpen] = useState(false)
  const [creditOpen, setCreditOpen] = useState(false)
  const [splitOpen, setSplitOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [splitAmount, setSplitAmount] = useState('')

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-5">
        <PaymentTile icon={CashIcon} tone="orange" dotTone="orange" label="Cash" onClick={() => onSettle({ mode: 'cash' })} />
        <PaymentTile icon={UpiIcon} tone="orange" dotTone="green" label="UPI" onClick={() => setQrOpen(true)} />
        <PaymentTile icon={CreditIcon} tone="orange" dotTone="orange" label="Credit" onClick={() => setCreditOpen(true)} />
        <PaymentTile icon={SplitIcon} tone="green" dotTone="green" label="Split" onClick={() => setSplitOpen(true)} />
      </div>

      <QrDialog
        open={qrOpen}
        onOpenChange={setQrOpen}
        shopName={shopName}
        amount={total}
        onConfirm={() => onSettle({ mode: 'upi' })}
      />

      <Sheet open={creditOpen} onOpenChange={setCreditOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Whose account?</SheetTitle>
          </SheetHeader>
          <TextField
            label="Customer name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Sharma ji"
            autoFocus
          />
          <Button
            variant="primary"
            size="primary"
            disabled={!customerName.trim()}
            onClick={() => {
              onSettle({ mode: 'udhaar', customerName: customerName.trim() })
              setCreditOpen(false)
              setCustomerName('')
            }}
          >
            Put {total > 0 ? `on ${customerName.trim() || 'their'} account` : 'on account'}
          </Button>
        </SheetContent>
      </Sheet>

      <Sheet open={splitOpen} onOpenChange={setSplitOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Split payment</SheetTitle>
          </SheetHeader>
          <TextField
            label="Cash received now"
            type="number"
            inputMode="decimal"
            value={splitAmount}
            onChange={(e) => setSplitAmount(e.target.value)}
            placeholder="200"
            autoFocus
          />
          <TextField
            label="Rest on whose account?"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Sharma ji"
          />
          <Button
            variant="primary"
            size="primary"
            disabled={!customerName.trim() || !splitAmount}
            onClick={() => {
              onSettle({ mode: 'cash', splitAmount: parseFloat(splitAmount), customerName: customerName.trim() })
              setSplitOpen(false)
              setSplitAmount('')
              setCustomerName('')
            }}
          >
            Settle split
          </Button>
        </SheetContent>
      </Sheet>
    </>
  )
}
