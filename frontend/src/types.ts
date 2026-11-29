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

export interface ApiError {
  error: string
  message: string
}
