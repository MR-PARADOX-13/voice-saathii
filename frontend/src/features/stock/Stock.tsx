import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useOutletContext } from 'react-router-dom'
import { ClipboardText, MagnifyingGlass, Package, PencilSimple } from '@phosphor-icons/react'
import type { ShellContext } from '@/components/AppLayout'
import { Button } from '@/components/Button'
import { ItemIcon } from '@/components/ItemIcon'
import { Skeleton } from '@/components/Skeleton'
import { TextField } from '@/components/TextField'
import { useProducts } from '@/hooks/useProducts'
import { guessCategory } from '@/services/categorize'
import { StockLevelBar } from '@/features/stock/StockLevelBar'

export function Stock() {
  const { ready, refreshKey, headerActions } = useOutletContext<ShellContext>()
  const { products, loading } = useProducts(ready, refreshKey)
  const [search, setSearch] = useState('')

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = query ? products.filter((p) => p.name.toLowerCase().includes(query)) : products
    return [...filtered].sort((a, b) => a.stock_qty / Math.max(a.low_stock_at, 1) - b.stock_qty / Math.max(b.low_stock_at, 1))
  }, [products, search])

  if (loading) {
    return (
      <div className="flex flex-col gap-3 pt-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 pb-2">
      {headerActions &&
        createPortal(
          <Button variant="primary" asChild className="bg-linear-to-b from-action to-action-hover">
            <Link to="/stock/order-list">
              <ClipboardText size={18} weight="bold" />
              Order list
              <PencilSimple size={16} weight="bold" />
            </Link>
          </Button>,
          headerActions,
        )}

      <div className="relative">
        <TextField value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search items" aria-label="Search stock" className="pr-11" />
        <MagnifyingGlass size={20} aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-text-secondary" />
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-(--radius-panel) border border-dashed border-rule py-12 text-center">
          <Package size={32} weight="bold" className="text-text-muted" />
          <p className="text-body text-text-secondary">No items in stock yet</p>
        </div>
      ) : (
        <div className="flex flex-col">
          {visible.map((p) => (
            <Link
              key={p.id}
              to={`/stock/${p.id}`}
              className="tap-min flex items-center gap-3 rounded-(--radius-control) px-1 py-2 hover:bg-surface"
            >
              <ItemIcon category={guessCategory(p.name)} size={30} className="shrink-0 text-text-secondary" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-body font-medium capitalize">{p.name}</span>
                  <span className="shrink-0 text-caption text-text-muted tabular-nums">
                    {p.stock_qty} {p.unit}
                  </span>
                </div>
                <StockLevelBar stockQty={p.stock_qty} lowStockAt={p.low_stock_at} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
