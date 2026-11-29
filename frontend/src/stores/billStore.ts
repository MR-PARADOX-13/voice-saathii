import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import { db, kvGet, kvSet } from '@/db/db'
import type { BillLine } from '@/types/bill'

const dexieStorage: StateStorage = {
  getItem: async (name) => (await kvGet<string>(name)) ?? null,
  setItem: async (name, value) => kvSet(name, value),
  removeItem: async (name) => {
    await db.keyValue.delete(name)
  },
}

interface BillState {
  lines: BillLine[]
  customerName: string | null
  addLine: (line: Omit<BillLine, 'id'>) => void
  updateQty: (id: string, qty: number) => void
  removeLine: (id: string) => void
  setCustomerName: (name: string | null) => void
  clear: () => void
  total: () => number
}

export const useBillStore = create<BillState>()(
  persist(
    (set, get) => ({
      lines: [],
      customerName: null,
      addLine: (line) =>
        set((state) => ({
          lines: [...state.lines, { ...line, id: crypto.randomUUID() }],
        })),
      updateQty: (id, qty) =>
        set((state) => ({
          lines: state.lines.map((l) =>
            l.id === id && qty > 0
              ? { ...l, qty, total: l.unitPrice ? Math.round(l.unitPrice * qty * 100) / 100 : l.total }
              : l,
          ),
        })),
      removeLine: (id) => set((state) => ({ lines: state.lines.filter((l) => l.id !== id) })),
      setCustomerName: (name) => set({ customerName: name }),
      clear: () => set({ lines: [], customerName: null }),
      total: () => get().lines.reduce((sum, l) => sum + l.total, 0),
    }),
    { name: 'voicesaathi-draft-bill', storage: createJSONStorage(() => dexieStorage) },
  ),
)
