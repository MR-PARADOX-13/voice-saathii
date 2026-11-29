import { useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { ArrowLeft, Phone, WhatsappLogo } from '@phosphor-icons/react'
import type { ShellContext } from '@/components/AppLayout'
import { Amount } from '@/components/Amount'
import { Button } from '@/components/Button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/Sheet'
import { Skeleton } from '@/components/Skeleton'
import { TextField } from '@/components/TextField'
import { useCustomerLedger } from '@/hooks/useCustomerLedger'
import { useCustomers } from '@/hooks/useCustomers'
import { createUdhaar } from '@/lib/api'
import { useSnackbarStore } from '@/stores/snackbarStore'

function waLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '')
  const withCountryCode = digits.length === 10 ? `91${digits}` : digits
  return `https://wa.me/${withCountryCode}?text=${encodeURIComponent(message)}`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

export function CustomerLedger() {
  const { id } = useParams<{ id: string }>()
  const { ready, refreshKey: shellRefreshKey } = useOutletContext<ShellContext>()
  const [localRefreshKey, setLocalRefreshKey] = useState(0)
  const refreshKey = shellRefreshKey + localRefreshKey
  const { customers } = useCustomers(ready, refreshKey)
  const { entries, loading } = useCustomerLedger(id, ready, refreshKey)
  const show = useSnackbarStore((s) => s.show)

  const [paymentOpen, setPaymentOpen] = useState(false)
  const [amount, setAmount] = useState('')

  const customer = customers.find((c) => c.id === id)

  async function recordPayment() {
    const value = parseFloat(amount)
    if (!id || !value || value <= 0) return
    await createUdhaar({ customer_id: id, kind: 'received', amount: value, note: 'Recorded from Khata' })
    show(`Payment of ₹${value} recorded.`)
    setAmount('')
    setPaymentOpen(false)
    setLocalRefreshKey((k) => k + 1)
  }

  if (loading || !customer) {
    return (
      <div className="flex flex-col gap-3 pt-4">
        <Skeleton className="h-8 w-48" />
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 border-l-[3px] border-owed/70 pt-4 pl-4">
      <Link to="/khata" className="tap-min inline-flex w-fit items-center gap-1 text-label text-text-secondary">
        <ArrowLeft size={16} weight="bold" />
        Khata
      </Link>

      <div className="flex items-baseline justify-between">
        <div>
          <h1 className="text-title font-medium">{customer.name}</h1>
          {customer.phone && <p className="text-caption text-text-muted">{customer.phone}</p>}
        </div>
        <Amount value={customer.balance} tone={customer.balance > 0 ? 'owed' : 'received'} className="text-heading" />
      </div>

      <div className="flex gap-2">
        <Button variant="primary" onClick={() => setPaymentOpen(true)}>
          Record payment
        </Button>
        {customer.phone && (
          <>
            <Button variant="secondary" asChild>
              <a
                href={waLink(
                  customer.phone,
                  `Namaste ${customer.name}, aapka hamari dukaan mein ₹${customer.balance} baaki hai. Dhanyawad.`,
                )}
                target="_blank"
                rel="noreferrer"
              >
                <WhatsappLogo size={18} weight="bold" />
                Remind
              </a>
            </Button>
            <Button variant="secondary" asChild>
              <a href={`tel:${customer.phone}`}>
                <Phone size={18} weight="bold" />
                Call
              </a>
            </Button>
          </>
        )}
      </div>

      {entries.length === 0 ? (
        <p className="py-8 text-center text-body text-text-secondary">No entries yet on this account.</p>
      ) : (
        <div className="flex flex-col">
          <div className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-3 border-b-[1.5px] border-text pb-2 text-caption text-text-muted">
            <span>Date</span>
            <span>Note</span>
            <span className="text-right">Credit</span>
            <span className="text-right">Paid</span>
            <span className="text-right">Balance</span>
          </div>
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="grid grid-cols-[auto_1fr_auto_auto_auto] items-center gap-3 border-b border-rule py-2.5 text-label last:border-0"
            >
              <span className="text-caption text-text-muted tabular-nums">{formatDate(entry.created_at)}</span>
              <span className="truncate text-text-secondary">{entry.note ?? (entry.kind === 'given' ? 'Sale on credit' : 'Payment')}</span>
              <span className="text-right">{entry.kind === 'given' && <Amount value={entry.amount} tone="owed" />}</span>
              <span className="text-right">{entry.kind === 'received' && <Amount value={entry.amount} tone="received" />}</span>
              <Amount value={entry.running_balance} className="text-right" />
            </div>
          ))}
        </div>
      )}

      <Sheet open={paymentOpen} onOpenChange={setPaymentOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Record a payment from {customer.name}</SheetTitle>
          </SheetHeader>
          <TextField
            label="Amount received"
            type="number"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="500"
            autoFocus
          />
          <Button variant="primary" size="primary" disabled={!amount} onClick={recordPayment}>
            Record ₹{amount || 0}
          </Button>
        </SheetContent>
      </Sheet>
    </div>
  )
}
