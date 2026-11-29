import { useEffect, useState } from 'react'
import { getDailyReports, getSales } from '@/lib/api'
import type { DailyReportRow, Sale } from '@/types'

export type ModeTotals = Record<'cash' | 'upi' | 'udhaar', number>

/** YYYY-MM-DD in IST - the backend buckets days in IST, not UTC. */
export function istDay(d: Date): string {
  return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

export function totalsByDay(sales: Sale[]): Record<string, ModeTotals> {
  const out: Record<string, ModeTotals> = {}
  for (const sale of sales) {
    const day = istDay(new Date(sale.created_at))
    const bucket = (out[day] ??= { cash: 0, upi: 0, udhaar: 0 })
    if (sale.payment_mode in bucket) bucket[sale.payment_mode as keyof ModeTotals] += sale.total
  }
  return out
}

export function useReports(ready: boolean, days: number, refreshKey = 0) {
  const [rows, setRows] = useState<DailyReportRow[]>([])
  const [modesByDay, setModesByDay] = useState<Record<string, ModeTotals>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    setLoading(true)
    const to = new Date()
    const from = new Date()
    from.setDate(from.getDate() - (days - 1))
    Promise.all([getDailyReports(istDay(from), istDay(to)), getSales(istDay(from), istDay(to))]).then(([data, sales]) => {
      if (!cancelled) {
        setRows(data)
        setModesByDay(totalsByDay(sales))
        setLoading(false)
      }
    }).catch(() => {
      if (!cancelled) setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [ready, days, refreshKey])

  return { rows, modesByDay, loading }
}
