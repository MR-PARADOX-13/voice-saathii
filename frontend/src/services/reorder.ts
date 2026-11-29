import type { Product } from '@/types'

export interface ReorderLine {
  product: Product
  suggestedQty: number
}

/** Items at or below their low-stock mark, with a suggested reorder quantity
 * that would bring them back up to double that mark. */
export function buildReorderList(products: Product[]): ReorderLine[] {
  return products
    .filter((p) => p.stock_qty <= p.low_stock_at)
    .map((p) => ({ product: p, suggestedQty: Math.max(1, Math.ceil(p.low_stock_at * 2 - p.stock_qty)) }))
    .sort((a, b) => a.product.stock_qty - b.product.stock_qty)
}

export function reorderListToText(lines: ReorderLine[]): string {
  return lines.map((l) => `${l.product.name} - ${l.suggestedQty} ${l.product.unit}`).join('\n')
}

export function reorderListToCsv(lines: ReorderLine[]): string {
  const header = 'Item,Suggested qty,Unit'
  const rows = lines.map((l) => `${l.product.name},${l.suggestedQty},${l.product.unit}`)
  return [header, ...rows].join('\n')
}
