import { useEffect, useState } from 'react'
import { getToken, loginDemo, setToken } from '@/lib/api'
import type { Shop } from '@/types'

export function useAuth() {
  const [shop, setShop] = useState<Shop | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function ensureAuth() {
      if (!getToken()) {
        try {
          const { token, shop: demoShop } = await loginDemo()
          setToken(token)
          if (!cancelled) setShop(demoShop)
        } catch {
          // Demo mode may be off; the backend falls back to the demo shop
          // for unauthenticated requests anyway, so the app still works.
        }
      }
      if (!cancelled) setReady(true)
    }
    ensureAuth()
    return () => {
      cancelled = true
    }
  }, [])

  return { shop, ready }
}
