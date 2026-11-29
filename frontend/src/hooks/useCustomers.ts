import { useEffect, useState } from 'react'
import { getCustomers } from '@/lib/api'
import type { Customer } from '@/types'

export function useCustomers(ready: boolean, refreshKey = 0) {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    getCustomers().then((data) => {
      if (!cancelled) {
        setCustomers(data)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [ready, refreshKey])

  return { customers, loading }
}
