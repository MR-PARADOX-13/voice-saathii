import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemePreference = 'light' | 'dark' | 'system'
export type TextSize = 'S' | 'M' | 'L' | 'XL'

interface SettingsState {
  theme: ThemePreference
  textSize: TextSize
  highContrast: boolean
  autoRunEnabled: boolean
  autoRunDelayMs: number
  confirmationLimit: number
  soundEnabled: boolean
  welcomeSeen: boolean
  setWelcomeSeen: (seen: boolean) => void
  setTheme: (theme: ThemePreference) => void
  setTextSize: (size: TextSize) => void
  setHighContrast: (on: boolean) => void
  setAutoRunEnabled: (on: boolean) => void
  setAutoRunDelayMs: (ms: number) => void
  setConfirmationLimit: (amount: number) => void
  setSoundEnabled: (on: boolean) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      textSize: 'L',
      highContrast: false,
      autoRunEnabled: true,
      autoRunDelayMs: 1200,
      confirmationLimit: 2000,
      soundEnabled: true,
      welcomeSeen: false,
      setWelcomeSeen: (welcomeSeen) => set({ welcomeSeen }),
      setTheme: (theme) => set({ theme }),
      setTextSize: (textSize) => set({ textSize }),
      setHighContrast: (highContrast) => set({ highContrast }),
      setAutoRunEnabled: (autoRunEnabled) => set({ autoRunEnabled }),
      setAutoRunDelayMs: (autoRunDelayMs) => set({ autoRunDelayMs }),
      setConfirmationLimit: (confirmationLimit) => set({ confirmationLimit }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
    }),
    { name: 'voicesaathi-settings' },
  ),
)
