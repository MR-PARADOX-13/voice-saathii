export interface Shop {
  id: string
  name: string
  language: string
}

export interface ParsedCommand {
  intent: string
  confidence: number
  item: string | null
  qty: number | null
  unit: string | null
  amount: number | null
  unit_price: number | null
  customer: string | null
  payment_mode: string | null
  category: string | null
  missing: string[]
  language: string
}

export type VoiceStatus = 'saved' | 'needs_confirmation' | 'query' | 'failed'

export interface VoiceCommandResult {
  status: VoiceStatus
  log_id: string
  parsed: ParsedCommand
  result: Record<string, unknown> | null
  reply_text: string
  speak: boolean
  warning?: string | null
}

export interface VoiceLog {
  id: string
  raw_text: string
  intent: string | null
  confidence: number | null
  status: string | null
  created_at: string
}

export interface DayPoint {
  date: string
  sales: number
  expenses: number
}

export interface DailyReportRow {
  date: string
  sales: number
  expenses: number
  profit: number
  credit_given: number
  credit_received: number
}

export interface Debtor {
  name: string
  balance: number
}

export interface LowStockItem {
  name: string
  stock_qty: number
  unit: string
  low_stock_at: number
}

export interface TopItem {
  item_name: string
  total: number
}

export interface Customer {
  id: string
  name: string
  phone: string | null
  balance: number
  created_at: string
  last_payment_at: string | null
}

export interface Product {
  id: string
  name: string
  unit: string
  stock_qty: number
  cost_price: number | null
  sell_price: number | null
  low_stock_at: number
  is_low_stock: boolean
  created_at: string
}

export interface DashboardSummary {
  date: string
  sales_total: number
  expenses_total: number
  cogs: number
  profit: number
  profit_is_estimate: boolean
  udhaar_outstanding: number
  top_debtors: Debtor[]
  low_stock: LowStockItem[]
  top_items: TopItem[]
  sales_by_payment_mode: Record<string, number>
  last_7_days: DayPoint[]
}

export interface SaleInput {
  item_name: string
  qty: number
  unit?: string
  unit_price?: number
  total: number
  payment_mode: 'cash' | 'upi' | 'udhaar'
  customer_name?: string
  customer_id?: string
  product_id?: string
}

export interface ProductPatch {
  name?: string
  unit?: string
  cost_price?: number
  sell_price?: number
  low_stock_at?: number
}

export interface LedgerEntry {
  id: string
  kind: 'given' | 'received'
  amount: number
  note: string | null
  created_at: string
  running_balance: number
}

export interface Sale {
  id: string
  product_id: string | null
  item_name: string
  qty: number
  unit: string | null
  unit_price: number | null
  total: number
  payment_mode: string
  customer_id: string | null
  source: string
  created_at: string
}

export interface UdhaarInput {
  customer_name?: string
  customer_id?: string
  kind: 'given' | 'received'
  amount: number
  note?: string
}

export interface ApiError {
  error: string
  message: string
}
