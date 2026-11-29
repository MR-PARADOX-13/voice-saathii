import { QRCodeSVG } from 'qrcode.react'
import { Button } from '@/components/Button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/Dialog'
import { formatAmount } from '@/components/Amount'

// Demo VPA: Sati has no real payment processor, so this is a locally-encoded
// UPI deep link for the owner's own banking app to scan — nothing is sent
// over the network.
function upiUri(shopName: string, amount: number) {
  const vpa = `${shopName.toLowerCase().replace(/[^a-z0-9]/g, '')}@upi`
  return `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(shopName)}&am=${amount.toFixed(2)}&cu=INR`
}

export function QrDialog({
  open,
  onOpenChange,
  shopName,
  amount,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  shopName: string
  amount: number
  onConfirm: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Scan to pay {formatAmount(amount)}</DialogTitle>
        </DialogHeader>
        <div className="flex justify-center py-4">
          <QRCodeSVG value={upiUri(shopName, amount)} size={200} bgColor="transparent" fgColor="var(--color-text)" />
        </div>
        <DialogFooter>
          <Button
            variant="primary"
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            Received
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
