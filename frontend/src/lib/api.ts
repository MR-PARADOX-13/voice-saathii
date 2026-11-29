import type {
  ApiError,
  Customer,
  DailyReportRow,
  DashboardSummary,
  LedgerEntry,
  Product,
  ProductPatch,
  Sale,
  SaleInput,
  Shop,
  UdhaarInput,
  VoiceCommandResult,
  VoiceLog,
} from '@/types'

import { useSettingsStore } from '@/stores/settingsStore'

const TOKEN_KEY = 'voicesaathi_token'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(path, { ...options, headers })
  const data = (await res.json().catch(() => ({}))) as T | ApiError
  if (!res.ok) {
    throw new Error((data as ApiError).message || 'Request failed')
  }
  return data as T
}

export function loginDemo(): Promise<{ token: string; shop: Shop }> {
  return request('/api/auth/demo', { method: 'POST' })
}

export function sendVoiceCommand(text: string, dryRun = false): Promise<VoiceCommandResult> {
  return request('/api/voice/command', {
    method: 'POST',
    body: JSON.stringify({ text, dry_run: dryRun, language: useSettingsStore.getState().replyLanguage }),
  })
}

export function confirmVoiceCommand(
  logId: string,
  overrides?: Record<string, unknown>,
): Promise<VoiceCommandResult> {
  return request('/api/voice/confirm', {
    method: 'POST',
    body: JSON.stringify({ log_id: logId, overrides }),
  })
}

export function undoLastVoiceCommand(): Promise<{ status: string; log_id: string }> {
  return request('/api/voice/undo', { method: 'POST' })
}

export function getVoiceHistory(limit = 10): Promise<VoiceLog[]> {
  return request(`/api/voice/history?limit=${limit}`)
}

export function getDashboardSummary(): Promise<DashboardSummary> {
  return request('/api/dashboard/summary')
}

export function getCustomers(): Promise<Customer[]> {
  return request('/api/customers')
}

export function getProducts(): Promise<Product[]> {
  return request('/api/products')
}

export function getDailyReports(from: string, to: string): Promise<DailyReportRow[]> {
  return request(`/api/reports/daily?from=${from}&to=${to}`)
}

// shortcut: the API caps a page at 500 sales, so a very busy month undercounts the per-day mode split; add a backend aggregate if that matters.
export function getSales(from: string, to: string): Promise<Sale[]> {
  return request(`/api/sales?from=${from}&to=${to}&limit=500`)
}

export function createSale(input: SaleInput): Promise<Sale> {
  return request('/api/sales', { method: 'POST', body: JSON.stringify(input) })
}

export function createUdhaar(input: UdhaarInput): Promise<unknown> {
  return request('/api/udhaar', { method: 'POST', body: JSON.stringify(input) })
}

export function getCustomerLedger(customerId: string): Promise<LedgerEntry[]> {
  return request(`/api/customers/${customerId}/ledger`)
}

export function updateProduct(id: string, patch: ProductPatch): Promise<Product> {
  return request(`/api/products/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
}

export function adjustStock(id: string, qtyChange: number, note?: string): Promise<Product> {
  return request(`/api/products/${id}/stock`, { method: 'POST', body: JSON.stringify({ qty_change: qtyChange, note }) })
}

export function resetDemoData(): Promise<void> {
  return request('/api/dev/reset-demo', { method: 'POST' })
}
