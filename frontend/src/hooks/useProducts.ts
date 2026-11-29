import { useEffect, useState } from 'react'
import { getProducts } from '@/lib/api'
import type { Product } from '@/types'

export function useProducts(ready: boolean, refreshKey = 0) {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!ready) return
    let cancelled = false
    getProducts().then((data) => {
      if (!cancelled) {
        setProducts(data)
        setLoading(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [ready, refreshKey])

  return { products, loading }
}
