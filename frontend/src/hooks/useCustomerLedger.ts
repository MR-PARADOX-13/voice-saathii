import { useEffect, useState } from 'react'
import { getCustomerLedger } from '@/lib/api'
import type { LedgerEntry } from '@/types'

export function useCustomerLedger(customerId: string | undefined, ready: boolean, refreshKey = 0) {
  const [entries, setEntries] = useState<LedgerEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!ready || !customerId) return
    let cancelled = false
    setLoading(true)
    getCustomerLedger(customerId).then((data) => {
      if (!cancelled) {
        setEntries(data)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [ready, customerId, refreshKey])

  return { entries, loading }
}
