import { useMemo } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { ArrowLeft, Copy, DownloadSimple } from '@phosphor-icons/react'
import type { ShellContext } from '@/components/AppLayout'
import { Button } from '@/components/Button'
import { ItemIcon } from '@/components/ItemIcon'
import { guessCategory } from '@/services/categorize'
import { buildReorderList, reorderListToCsv, reorderListToText } from '@/services/reorder'
import { useProducts } from '@/hooks/useProducts'
import { useSnackbarStore } from '@/stores/snackbarStore'

export function OrderList() {
  const { ready, refreshKey } = useOutletContext<ShellContext>()
  const { products } = useProducts(ready, refreshKey)
  const show = useSnackbarStore((s) => s.show)
  const lines = useMemo(() => buildReorderList(products), [products])

  async function copyList() {
    await navigator.clipboard.writeText(reorderListToText(lines))
    show('Order list copied.')
  }

  function downloadCsv() {
    const blob = new Blob([reorderListToCsv(lines)], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'order-list.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-4 pt-4">
      <Link to="/stock" className="tap-min inline-flex w-fit items-center gap-1 text-label text-text-secondary">
        <ArrowLeft size={16} weight="bold" />
        Stock
      </Link>

      <h1 className="text-title font-medium">Order list</h1>

      {lines.length === 0 ? (
        <p className="py-8 text-center text-body text-text-secondary">Nothing is low on stock right now.</p>
      ) : (
        <>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={copyList}>
              <Copy size={18} weight="bold" />
              Copy
            </Button>
            <Button variant="secondary" onClick={downloadCsv}>
              <DownloadSimple size={18} weight="bold" />
              Download CSV
            </Button>
          </div>
          <div className="flex flex-col">
            {lines.map(({ product, suggestedQty }) => (
              <div key={product.id} className="flex items-center gap-3 border-b border-rule py-3 last:border-0">
                <ItemIcon category={guessCategory(product.name)} size={24} className="shrink-0 text-text-secondary" />
                <span className="flex-1 truncate text-body capitalize">{product.name}</span>
                <span className="text-label tabular-nums text-text-secondary">
                  {suggestedQty} {product.unit}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
