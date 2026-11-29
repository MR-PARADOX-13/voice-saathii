import { cn } from '@/lib/utils'

const formatter = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export type AmountTone = 'default' | 'owed' | 'received'

const TONE_CLASS: Record<AmountTone, string> = {
  default: 'text-text',
  owed: 'text-owed',
  received: 'text-received',
}

export function formatAmount(value: number): string {
  const sign = value < 0 ? '-' : ''
  return `${sign}₹${formatter.format(Math.abs(value))}`
}

function spokenAmount(value: number): string {
  const n = Math.round(Math.abs(value))
  return `${value < 0 ? 'minus ' : ''}${n.toLocaleString('en-IN')} rupees`
}

/**
 * A money amount. `tone` carries meaning visually (colour) AND in the
 * visible label/sign — colour is never the only signal (owed/received
 * always print with a leading sign or are paired with a label by the
 * caller), per the "ledger paper and haldi" colour rules.
 */
export function Amount({
  value,
  tone = 'default',
  signed = false,
  className,
  as: Tag = 'span',
}: {
  value: number
  tone?: AmountTone
  signed?: boolean
  className?: string
  as?: 'span' | 'div'
}) {
  const prefix = signed ? (value > 0 ? '+ ' : value < 0 ? '' : '') : ''
  return (
    <Tag
      className={cn('amount font-medium tabular-nums', TONE_CLASS[tone], className)}
      aria-label={spokenAmount(value)}
    >
      {prefix}
      {formatAmount(value)}
    </Tag>
  )
}
