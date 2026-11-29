import { useEffect, useState } from 'react'
import { getDailyReports } from '@/lib/api'
import type { DailyReportRow } from '@/types'

function toDateString(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function useReports(ready: boolean, days: number, refreshKey = 0) {
  const [rows, setRows] = useState<DailyReportRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    setLoading(true)
    const to = new Date()
    const from = new Date()
    from.setDate(from.getDate() - (days - 1))
    getDailyReports(toDateString(from), toDateString(to)).then((data) => {
      if (!cancelled) {
        setRows(data)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [ready, days, refreshKey])

  return { rows, loading }
}
