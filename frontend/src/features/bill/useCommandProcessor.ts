import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatAmount } from '@/components/Amount'
import { useAuth } from '@/hooks/useAuth'
import { useCustomers } from '@/hooks/useCustomers'
import { useProducts } from '@/hooks/useProducts'
import { confirmVoiceCommand, createSale, createUdhaar, sendVoiceCommand, undoLastVoiceCommand } from '@/lib/api'
import { guessCategory } from '@/services/categorize'
import { speak } from '@/lib/speech'
import { parseCommand, type ClauseOutcome } from '@/services/parseCommand'
import { useBillStore } from '@/stores/billStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { useSnackbarStore } from '@/stores/snackbarStore'
import type { Product, VoiceCommandResult } from '@/types'
import type { SettleChoice } from '@/types/bill'

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

/** Owns the whole command-bar pipeline: parsing, the draft bill, settlement,
 * and the data that must refresh after a command changes something. Mounted
 * once in AppLayout so the command bar works the same from every screen. */
export function useCommandProcessor() {
  const { ready } = useAuth()
  const [refreshKey, setRefreshKey] = useState(0)
  const { customers } = useCustomers(ready, refreshKey)
  const { products } = useProducts(ready, refreshKey)

  const addLine = useBillStore((s) => s.addLine)
  const clearBill = useBillStore((s) => s.clear)
  const confirmationLimit = useSettingsStore((s) => s.confirmationLimit)
  const show = useSnackbarStore((s) => s.show)
  const navigate = useNavigate()

  const [stamp, setStamp] = useState<'paid' | 'credit' | null>(null)
  const [unclear, setUnclear] = useState<{ rawText: string; guess: string | null; candidates: Product[] } | null>(null)
  const [pendingSettle, setPendingSettle] = useState<SettleChoice | null>(null)
  const [pendingConfirm, setPendingConfirm] = useState<VoiceCommandResult | null>(null)

  function bump() {
    setRefreshKey((k) => k + 1)
  }

  function say(shouldSpeak: boolean, text: string) {
    const { soundEnabled, replyLanguage } = useSettingsStore.getState()
    if (shouldSpeak && soundEnabled) speak(text, replyLanguage)
  }

  function handleBackendResult(r: VoiceCommandResult) {
    if (r.status === 'needs_confirmation') {
      setPendingConfirm(r)
      return
    }
    setPendingConfirm(null)
    say(r.speak, r.reply_text)
    if (r.status === 'saved') {
      show(r.reply_text, async () => {
        await undoLastVoiceCommand()
        bump()
      })
      bump()
    } else {
      show(r.reply_text)
    }
  }

  async function submitConfirm(overrides: Record<string, unknown>) {
    if (!pendingConfirm) return
    try {
      handleBackendResult(await confirmVoiceCommand(pendingConfirm.log_id, overrides))
    } catch (err) {
      setPendingConfirm(null)
      show(err instanceof Error ? err.message : 'Could not save. Try again.')
    }
  }

  async function handleOutcome(outcome: ClauseOutcome) {
    switch (outcome.type) {
      case 'bill_line':
        addLine(outcome.line)
        return
      case 'unclear':
        setUnclear({ rawText: outcome.rawText, guess: outcome.guess, candidates: outcome.candidates })
        return
      case 'settlement':
        await trySettle(outcome.choice)
        return
      case 'navigate':
        navigate(outcome.to)
        return
      case 'reorder':
        navigate('/stock/order-list')
        return
      case 'reminder':
        show('Reminders Khata se bhejo.')
        navigate('/khata')
        return
      case 'backend':
        handleBackendResult(outcome.result)
        return
    }
  }

  async function processCommand(text: string) {
    const outcomes = await parseCommand(text, { customers, products, sendVoiceCommand })
    for (const outcome of outcomes) {
      await handleOutcome(outcome)
    }
  }

  async function trySettle(choice: SettleChoice) {
    const current = useBillStore.getState().lines
    if (current.length === 0) {
      show('Bill khaali hai.')
      return
    }
    const currentTotal = round2(current.reduce((sum, l) => sum + l.total, 0))
    if (currentTotal > confirmationLimit) {
      setPendingSettle(choice)
      return
    }
    await commitSettle(choice)
  }

  async function commitSettle(choice: SettleChoice) {
    const current = useBillStore.getState().lines
    const billTotal = round2(current.reduce((sum, l) => sum + l.total, 0))

    for (const line of current) {
      await createSale({
        item_name: line.itemName,
        qty: line.qty,
        unit: line.unit,
        unit_price: line.unitPrice,
        total: line.total,
        payment_mode: choice.mode,
        customer_name: choice.customerName,
        product_id: line.productId,
      })
    }

    if (choice.splitAmount != null && choice.customerName) {
      const remainder = round2(billTotal - choice.splitAmount)
      if (remainder > 0) {
        await createUdhaar({ customer_name: choice.customerName, kind: 'given', amount: remainder, note: 'Bill split at settle' })
      }
    }

    setStamp(choice.mode === 'udhaar' || choice.splitAmount != null ? 'credit' : 'paid')
    show(`Bill settled, ${formatAmount(billTotal)}.`)
    const totalWord = useSettingsStore.getState().replyLanguage === 'en' ? 'Total' : 'Kul'
    say(true, `${totalWord} ${formatAmount(billTotal)}.`)
    clearBill()
    bump()
    window.setTimeout(() => setStamp(null), 1500)
  }

  function pickCandidate(product: Product) {
    addLine({
      itemName: product.name,
      qty: 1,
      unit: product.unit,
      unitPrice: product.sell_price ?? undefined,
      total: product.sell_price ?? 0,
      productId: product.id,
      category: guessCategory(product.name),
    })
    setUnclear(null)
  }

  return {
    ready,
    refreshKey,
    processCommand,
    trySettle,
    commitSettle,
    stamp,
    unclear,
    dismissUnclear: () => setUnclear(null),
    pickCandidate,
    pendingSettle,
    cancelPendingSettle: () => setPendingSettle(null),
    pendingConfirm,
    submitConfirm,
    dismissConfirm: () => setPendingConfirm(null),
  }
}
