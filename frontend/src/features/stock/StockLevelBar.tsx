export function StockLevelBar({ stockQty, lowStockAt }: { stockQty: number; lowStockAt: number }) {
  const full = Math.max(lowStockAt * 2, 1)
  const pct = Math.max(0, Math.min(100, (stockQty / full) * 100))
  const tone = stockQty <= 0 ? 'bg-owed' : stockQty <= lowStockAt ? 'bg-warning' : 'bg-received'

  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-rule" role="img" aria-label={`${stockQty} in stock`}>
      <div className={`h-full rounded-full transition-[width] duration-(--motion-slow) ${tone}`} style={{ width: `${pct}%` }} />
    </div>
  )
}
