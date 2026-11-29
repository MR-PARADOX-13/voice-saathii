import { describe, expect, it } from 'vitest'
import type { Sale } from '@/types'
import { istDay, totalsByDay } from './useReports'

function sale(created_at: string, payment_mode: string, total: number): Sale {
  return { id: created_at, product_id: null, item_name: 'x', qty: 1, unit: null, unit_price: null, total, payment_mode, customer_id: null, source: 'test', created_at }
}

describe('totalsByDay', () => {
  it('buckets by IST day and payment mode', () => {
    const out = totalsByDay([
      sale('2026-11-28T20:00:00Z', 'cash', 50), // 01:30 IST on the 29th
      sale('2026-11-29T05:00:00Z', 'upi', 30),
      sale('2026-11-29T06:00:00Z', 'cash', 20),
      sale('2026-11-27T06:00:00Z', 'udhaar', 10),
    ])
    expect(out['2026-11-29']).toEqual({ cash: 70, upi: 30, udhaar: 0 })
    expect(out['2026-11-27']).toEqual({ cash: 0, upi: 0, udhaar: 10 })
    expect(out['2026-11-28']).toBeUndefined()
  })

  it('ignores unknown payment modes', () => {
    expect(totalsByDay([sale('2026-11-29T06:00:00Z', 'split', 5)])['2026-11-29']).toEqual({ cash: 0, upi: 0, udhaar: 0 })
  })

  it('formats IST day', () => {
    expect(istDay(new Date('2026-11-28T19:00:00Z'))).toBe('2026-11-29')
  })
})
