import type { ItemCategory } from '@/components/ItemIcon'

export interface BillLine {
  id: string
  itemName: string
  qty: number
  unit?: string
  unitPrice?: number
  total: number
  productId?: string
  category: ItemCategory
}

export type PaymentMode = 'cash' | 'upi' | 'udhaar'

export interface SettleChoice {
  mode: PaymentMode
  /** For a split: the amount collected in `mode`; the rest goes to udhaar. */
  splitAmount?: number
  customerName?: string
}
