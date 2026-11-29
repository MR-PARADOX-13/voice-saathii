import { useState } from 'react'
import { Button } from '@/components/Button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/Sheet'
import { TextField } from '@/components/TextField'
import type { VoiceCommandResult } from '@/types'

const FIELD_CONFIG: Record<string, { label: string; number?: boolean; placeholder?: string }> = {
  item: { label: 'Item name', placeholder: 'Rice' },
  qty: { label: 'Quantity', number: true, placeholder: '2' },
  amount: { label: 'Amount (₹)', number: true, placeholder: '100' },
  customer: { label: 'Customer name', placeholder: 'Sharma ji' },
}

/** Lets the shopkeeper fill in whatever the backend couldn't parse
 * (amount, customer, item, qty) and resubmits via /api/voice/confirm
 * instead of making them redictate the whole command. */
export function ConfirmSheet({
  result,
  onConfirm,
  onOpenChange,
}: {
  result: VoiceCommandResult
  onConfirm: (overrides: Record<string, unknown>) => Promise<void>
  onOpenChange: (open: boolean) => void
}) {
  const fields = result.parsed.missing
  const [values, setValues] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const allFilled = fields.every((f) => values[f]?.trim())

  async function submit() {
    const overrides: Record<string, unknown> = {}
    for (const field of fields) {
      const raw = values[field]?.trim()
      if (!raw) continue
      overrides[field] = FIELD_CONFIG[field]?.number ? parseFloat(raw) : raw
    }
    setBusy(true)
    try {
      await onConfirm(overrides)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open onOpenChange={onOpenChange}>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>Thoda aur batao</SheetTitle>
        </SheetHeader>
        <p className="text-body text-text-secondary">{result.reply_text}</p>
        {fields.map((field, i) => {
          const config = FIELD_CONFIG[field] ?? { label: field }
          return (
            <TextField
              key={field}
              label={config.label}
              type={config.number ? 'number' : 'text'}
              inputMode={config.number ? 'decimal' : undefined}
              placeholder={config.placeholder}
              value={values[field] ?? ''}
              onChange={(e) => setValues((v) => ({ ...v, [field]: e.target.value }))}
              autoFocus={i === 0}
            />
          )
        })}
        <Button variant="primary" size="primary" disabled={!allFilled || busy} onClick={submit}>
          Confirm
        </Button>
      </SheetContent>
    </Sheet>
  )
}
