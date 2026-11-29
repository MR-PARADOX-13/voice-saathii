import { create } from 'zustand'

interface SnackbarEntry {
  id: number
  message: string
  onUndo?: () => void
}

interface SnackbarState {
  current: SnackbarEntry | null
  show: (message: string, onUndo?: () => void) => void
  dismiss: () => void
}

let nextId = 0

export const useSnackbarStore = create<SnackbarState>((set) => ({
  current: null,
  show: (message, onUndo) => set({ current: { id: ++nextId, message, onUndo } }),
  dismiss: () => set({ current: null }),
}))
