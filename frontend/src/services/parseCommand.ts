import { guessCategory } from '@/services/categorize'
import type { Customer, ParsedCommand, Product, VoiceCommandResult } from '@/types'
import type { BillLine, PaymentMode, SettleChoice } from '@/types/bill'

// Mirrors backend/app/routers/voice.py's CONFIDENCE_CONFIRM — a clause this
// unsure (or missing a required field) isn't added to the bill silently.
const CONFIDENCE_CONFIRM = 0.75

const UNIT_QTY_RE = /\b\d+(\.\d+)?\s*(kilo|kg|gram|gm|litre|ltr|packet|pkt|piece|pcs|dozen|pav)\b/i

export type ClauseOutcome =
  | { type: 'bill_line'; rawText: string; line: Omit<BillLine, 'id'> }
  | { type: 'unclear'; rawText: string; guess: string | null; candidates: Product[] }
  | { type: 'settlement'; rawText: string; choice: SettleChoice }
  | { type: 'navigate'; rawText: string; to: string }
  | { type: 'reorder'; rawText: string }
  | { type: 'reminder'; rawText: string; threshold: number }
  | { type: 'backend'; rawText: string; result: VoiceCommandResult }

export interface ParseDeps {
  sendVoiceCommand: (text: string, dryRun: boolean) => Promise<VoiceCommandResult>
  customers: Pick<Customer, 'id' | 'name'>[]
  products: Product[]
}

/** Splits dictated/typed text into one clause per item/instruction. Commas, "aur" and "and" are the shop's own natural way of listing several things in one breath. */
export function splitClauses(text: string): string[] {
  return text
    .split(/\s*(?:,|\+|\baur\b|\band\b)\s*/i)
    .map((s) => s.trim())
    .filter(Boolean)
}

function findCustomerMention(clause: string, customers: Pick<Customer, 'name'>[]): string | undefined {
  const lower = clause.toLowerCase()
  return customers.find((c) => c.name && lower.includes(c.name.toLowerCase()))?.name
}

/** A settlement instruction ("paid by UPI", "cash 200 rest on credit") — never an item line, which always states a quantity + unit. */
// A completed-action verb means this clause is reporting a transaction
// ("Ramesh ko 500 udhaar diye"), not telling the current bill how to settle.
const TRANSACTION_VERB_RE = /\b(diye|diya|di|liye|wapas|mile|becha|becho|give|gave|lend|lent)\b/i

export function matchSettlement(clause: string, customers: Pick<Customer, 'name'>[]): SettleChoice | null {
  if (UNIT_QTY_RE.test(clause) || TRANSACTION_VERB_RE.test(clause)) return null

  const upi = /\bupi\b/i.test(clause)
  const cash = /\bcash\b|\bnakad\b/i.test(clause)
  const credit = /\bkhata\b|\bkhate\b|\budhaar\b|\bcredit\b|\baccount\b/i.test(clause)
  if (!upi && !cash && !credit) return null

  const customerName = findCustomerMention(clause, customers)
  const amountMatch = clause.match(/(\d+(?:\.\d+)?)/)
  const hasRestWord = /\brest\b|\bbaaki\b|\bremaining\b/i.test(clause)

  if (cash && credit && hasRestWord && amountMatch) {
    return { mode: 'cash', splitAmount: parseFloat(amountMatch[1]), customerName }
  }
  if (upi) return { mode: 'upi' as PaymentMode, customerName }
  if (cash) return { mode: 'cash' as PaymentMode, customerName }
  return { mode: 'udhaar' as PaymentMode, customerName }
}

const NAV_ROUTES: [RegExp, string][] = [
  [/khata/i, '/khata'],
  [/stock/i, '/stock'],
  [/report|hisaab/i, '/reports'],
  [/activity/i, '/activity'],
  [/setting/i, '/settings'],
  [/bill(ing)?/i, '/'],
]

export function matchNavigation(clause: string, customers: Pick<Customer, 'id' | 'name'>[]): { to: string } | null {
  // "Who owes me money?" / "kaun kaun baaki hai" is answered by the Khata list itself.
  if (/\bwho owes (me|money)\b|\bkaun\b.*\bbaaki\b/i.test(clause)) return { to: '/khata' }
  if (!/\b(open|show|go to)\b/i.test(clause)) return null
  for (const [pattern, to] of NAV_ROUTES) {
    if (pattern.test(clause)) return { to }
  }
  const lower = clause.toLowerCase()
  const match = customers.find((c) => c.name && lower.includes(c.name.toLowerCase()))
  if (match) return { to: `/khata/${match.id}` }
  return null
}

export function matchReorder(clause: string): boolean {
  return /\border list\b|\breorder\b|\bmake.*order\b/i.test(clause)
}

export function matchReminder(clause: string): { threshold: number } | null {
  if (!/\bremind\b/i.test(clause)) return null
  const amountMatch = clause.match(/(\d+(?:\.\d+)?)/)
  return { threshold: amountMatch ? parseFloat(amountMatch[1]) : 1000 }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

function findProductMatch(guess: string | null, products: Product[]): Product | undefined {
  if (!guess) return undefined
  const lower = guess.toLowerCase()
  return (
    products.find((p) => p.name.toLowerCase() === lower) ??
    products.find((p) => p.name.toLowerCase().includes(lower) || lower.includes(p.name.toLowerCase()))
  )
}

function findCandidates(guess: string | null, products: Product[]): Product[] {
  if (!guess) return []
  const lower = guess.toLowerCase()
  return products
    .map((p) => ({ p, score: p.name.toLowerCase().includes(lower) || lower.includes(p.name.toLowerCase()) ? 1 : 0 }))
    .filter((x) => x.score > 0)
    .slice(0, 3)
    .map((x) => x.p)
}

function toBillLine(parsed: ParsedCommand, products: Product[]): Omit<BillLine, 'id'> {
  const qty = parsed.qty ?? 1
  const product = findProductMatch(parsed.item, products)
  let total = parsed.amount ?? undefined
  if (total == null && product?.sell_price != null) total = round2(qty * product.sell_price)
  if (total == null) total = 0
  let unitPrice = parsed.unit_price ?? undefined
  if (unitPrice == null && qty) unitPrice = round2(total / qty)
  const itemName = parsed.item ?? product?.name ?? 'item'
  return {
    itemName,
    qty,
    unit: parsed.unit ?? product?.unit,
    unitPrice,
    total,
    productId: product?.id,
    category: guessCategory(itemName),
  }
}

/** Parses one dictated/typed command into an ordered list of things to do with it. Item lines accumulate into the draft bill; every other kind of instruction (credit, expense, stock, a question, settling the bill, navigating) resolves immediately. */
export async function parseCommand(text: string, deps: ParseDeps): Promise<ClauseOutcome[]> {
  const clauses = splitClauses(text)
  const outcomes: ClauseOutcome[] = []

  for (const clause of clauses) {
    // Navigation is checked first: "open khata" would otherwise also look
    // like a settlement instruction (it contains the word "khata").
    const nav = matchNavigation(clause, deps.customers)
    if (nav) {
      outcomes.push({ type: 'navigate', rawText: clause, to: nav.to })
      continue
    }
    const settlement = matchSettlement(clause, deps.customers)
    if (settlement) {
      outcomes.push({ type: 'settlement', rawText: clause, choice: settlement })
      continue
    }
    if (matchReorder(clause)) {
      outcomes.push({ type: 'reorder', rawText: clause })
      continue
    }
    const reminder = matchReminder(clause)
    if (reminder) {
      outcomes.push({ type: 'reminder', rawText: clause, threshold: reminder.threshold })
      continue
    }

    const preview = await deps.sendVoiceCommand(clause, true)
    if (preview.parsed.intent === 'add_sale') {
      const unsure = preview.parsed.confidence < CONFIDENCE_CONFIRM || preview.parsed.missing.length > 0
      if (unsure) {
        outcomes.push({
          type: 'unclear',
          rawText: clause,
          guess: preview.parsed.item,
          candidates: findCandidates(preview.parsed.item, deps.products),
        })
      } else {
        outcomes.push({ type: 'bill_line', rawText: clause, line: toBillLine(preview.parsed, deps.products) })
      }
      continue
    }

    const result = await deps.sendVoiceCommand(clause, false)
    outcomes.push({ type: 'backend', rawText: clause, result })
  }

  return outcomes
}
