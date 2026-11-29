import { useState } from 'react'
import { ChatCircleText, CreditCard, Money, QrCode } from '@phosphor-icons/react'
import { Button } from '@/components/Button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/Sheet'
import { TextField } from '@/components/TextField'
import { QrDialog } from '@/features/bill/QrDialog'
import type { SettleChoice } from '@/types/bill'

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
      <div className="grid grid-cols-4 gap-2">
        <Button variant="secondary" className="flex-col gap-1" onClick={() => onSettle({ mode: 'cash' })}>
          <Money size={22} weight="bold" />
          Cash
        </Button>
        <Button variant="secondary" className="flex-col gap-1" onClick={() => setQrOpen(true)}>
          <QrCode size={22} weight="bold" />
          UPI
        </Button>
        <Button variant="secondary" className="flex-col gap-1" onClick={() => setCreditOpen(true)}>
          <ChatCircleText size={22} weight="bold" />
          Credit
        </Button>
        <Button variant="secondary" className="flex-col gap-1" onClick={() => setSplitOpen(true)}>
          <CreditCard size={22} weight="bold" />
          Split
        </Button>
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
