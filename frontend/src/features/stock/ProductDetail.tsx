import { useEffect, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { ArrowLeft } from '@phosphor-icons/react'
import type { ShellContext } from '@/components/AppLayout'
import { Button } from '@/components/Button'
import { ItemIcon } from '@/components/ItemIcon'
import { Skeleton } from '@/components/Skeleton'
import { TextField } from '@/components/TextField'
import { useProducts } from '@/hooks/useProducts'
import { adjustStock, updateProduct } from '@/lib/api'
import { guessCategory } from '@/services/categorize'
import { StockLevelBar } from '@/features/stock/StockLevelBar'
import { useSnackbarStore } from '@/stores/snackbarStore'

export function ProductDetail() {
  const { id } = useParams<{ id: string }>()
  const { ready, refreshKey: shellRefreshKey } = useOutletContext<ShellContext>()
  const [localRefreshKey, setLocalRefreshKey] = useState(0)
  const { products, loading } = useProducts(ready, shellRefreshKey + localRefreshKey)
  const show = useSnackbarStore((s) => s.show)

  const product = products.find((p) => p.id === id)

  const [unit, setUnit] = useState('')
  const [costPrice, setCostPrice] = useState('')
  const [sellPrice, setSellPrice] = useState('')
  const [lowStockAt, setLowStockAt] = useState('')
  const [adjustment, setAdjustment] = useState('')

  useEffect(() => {
    if (!product) return
    setUnit(product.unit)
    setCostPrice(product.cost_price?.toString() ?? '')
    setSellPrice(product.sell_price?.toString() ?? '')
    setLowStockAt(product.low_stock_at.toString())
  }, [product?.id])

  function bump() {
    setLocalRefreshKey((k) => k + 1)
  }

  async function saveChanges() {
    if (!id) return
    await updateProduct(id, {
      unit,
      cost_price: costPrice ? parseFloat(costPrice) : undefined,
      sell_price: sellPrice ? parseFloat(sellPrice) : undefined,
      low_stock_at: lowStockAt ? parseFloat(lowStockAt) : undefined,
    })
    show('Saved.')
    bump()
  }

  async function applyAdjustment(sign: 1 | -1) {
    const value = parseFloat(adjustment)
    if (!id || !value) return
    await adjustStock(id, sign * value, 'Manual stock adjustment')
    show(`Stock ${sign > 0 ? 'added' : 'removed'}.`)
    setAdjustment('')
    bump()
  }

  if (loading || !product) {
    return (
      <div className="flex flex-col gap-3 pt-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 pt-4">
      <Link to="/stock" className="tap-min inline-flex w-fit items-center gap-1 text-label text-text-secondary">
        <ArrowLeft size={16} weight="bold" />
        Stock
      </Link>

      <div className="flex items-center gap-3">
        <ItemIcon category={guessCategory(product.name)} size={32} />
        <h1 className="text-title font-medium capitalize">{product.name}</h1>
      </div>

      <div className="flex flex-col gap-2 rounded-(--radius-panel) border border-rule p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-label text-text-secondary">In stock</span>
          <span className="text-heading font-medium tabular-nums">
            {product.stock_qty} {product.unit}
          </span>
        </div>
        <StockLevelBar stockQty={product.stock_qty} lowStockAt={product.low_stock_at} />
      </div>

      <div className="flex flex-col gap-3 rounded-(--radius-panel) border border-rule p-4">
        <h2 className="text-label font-medium text-text-secondary">Adjust stock</h2>
        <div className="flex gap-2">
          <TextField
            value={adjustment}
            onChange={(e) => setAdjustment(e.target.value)}
            type="number"
            inputMode="decimal"
            placeholder={`Qty (${product.unit})`}
            className="flex-1"
            aria-label="Stock adjustment quantity"
          />
          <Button variant="secondary" onClick={() => applyAdjustment(1)} disabled={!adjustment}>
            Add
          </Button>
          <Button variant="secondary" onClick={() => applyAdjustment(-1)} disabled={!adjustment}>
            Remove
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-(--radius-panel) border border-rule p-4">
        <h2 className="text-label font-medium text-text-secondary">Details</h2>
        <TextField label="Unit" value={unit} onChange={(e) => setUnit(e.target.value)} />
        <TextField label="Cost price" type="number" inputMode="decimal" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} />
        <TextField label="Sell price" type="number" inputMode="decimal" value={sellPrice} onChange={(e) => setSellPrice(e.target.value)} />
        <TextField label="Low stock at" type="number" inputMode="decimal" value={lowStockAt} onChange={(e) => setLowStockAt(e.target.value)} />
        <Button variant="primary" onClick={saveChanges}>
          Save changes
        </Button>
      </div>
    </div>
  )
}
