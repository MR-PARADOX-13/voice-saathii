import { describe, expect, it } from 'vitest'
import {
  matchNavigation,
  matchReminder,
  matchReorder,
  matchSettlement,
  parseCommand,
  splitClauses,
  type ParseDeps,
} from './parseCommand'
import type { Product, VoiceCommandResult } from '@/types'

const CUSTOMERS = [
  { id: 'c1', name: 'Ramesh' },
  { id: 'c2', name: 'Sharma ji' },
  { id: 'c3', name: 'Gupta ji' },
]

const PRODUCTS: Product[] = [
  { id: 'p1', name: 'rice', unit: 'kg', stock_qty: 50, cost_price: 40, sell_price: 50, low_stock_at: 5, is_low_stock: false, created_at: '' },
  { id: 'p2', name: 'tata salt', unit: 'pcs', stock_qty: 20, cost_price: 18, sell_price: 22, low_stock_at: 5, is_low_stock: false, created_at: '' },
  { id: 'p3', name: 'parle-g', unit: 'pcs', stock_qty: 30, cost_price: 8, sell_price: 10, low_stock_at: 5, is_low_stock: false, created_at: '' },
  { id: 'p4', name: 'cheeni', unit: 'kg', stock_qty: 10, cost_price: 40, sell_price: 45, low_stock_at: 2, is_low_stock: false, created_at: '' },
  { id: 'p5', name: 'maggi', unit: 'packet', stock_qty: 3, cost_price: 10, sell_price: 14, low_stock_at: 10, is_low_stock: true, created_at: '' },
]

function parsed(overrides: Partial<VoiceCommandResult['parsed']>): VoiceCommandResult['parsed'] {
  return {
    intent: 'unknown',
    confidence: 0.9,
    item: null,
    qty: null,
    unit: null,
    amount: null,
    unit_price: null,
    customer: null,
    payment_mode: null,
    category: null,
    missing: [],
    language: 'hinglish',
    ...overrides,
  }
}

function result(overrides: Partial<VoiceCommandResult['parsed']>, extra: Partial<VoiceCommandResult> = {}): VoiceCommandResult {
  return {
    status: 'query',
    log_id: 'log-1',
    parsed: parsed(overrides),
    result: null,
    reply_text: '',
    speak: false,
    ...extra,
  }
}

const FIXTURES: Record<string, VoiceCommandResult> = {
  '2 kg rice': result({ intent: 'add_sale', item: 'rice', qty: 2, unit: 'kg' }),
  '1 tata salt': result({ intent: 'add_sale', item: 'tata salt', qty: 1 }),
  '3 parle-g': result({ intent: 'add_sale', item: 'parle-g', qty: 3 }),
  "2 kilo cheeni 90 rupaye mein becha": result({ intent: 'add_sale', item: 'cheeni', qty: 2, unit: 'kilo', amount: 90 }),
  '10 packet maggi stock mein aaye': result({ intent: 'add_stock', item: 'maggi', qty: 10, unit: 'packet' }, { status: 'saved', reply_text: 'Maggi stock updated.' }),
  'ramesh ko 500 rupaye udhaar diye': result(
    { intent: 'give_udhaar', customer: 'Ramesh', amount: 500 },
    { status: 'saved', reply_text: '500 Ramesh ke khate mein.' },
  ),
  'gupta ji ne 500 diye': result(
    { intent: 'receive_udhaar', customer: 'Gupta ji', amount: 500 },
    { status: 'saved', reply_text: '500 jama.' },
  ),
  'bijli ka bill 1200 rupaye bhara': result(
    { intent: 'add_expense', category: 'bijli', amount: 1200 },
    { status: 'saved', reply_text: 'Expense saved.' },
  ),
  'aaj kitna kamaya': result(
    { intent: 'query_summary' },
    { status: 'query', reply_text: 'Aaj ki bikri 0.', result: { sales_total: 0 } },
  ),
  'cheeni kitni bachi hai': result(
    { intent: 'query_stock', item: 'cheeni' },
    { status: 'query', reply_text: 'Cheeni 10 kg bachi hai.', result: { stock_qty: 10 } },
  ),
  'ek tel': result({ intent: 'add_sale', item: null, confidence: 0.4, missing: ['item'] }),
  'xyz gibberish qwerty': result(
    { intent: 'unknown', confidence: 0.2 },
    { status: 'failed', reply_text: 'Samajh nahi aaya.' },
  ),
}

function makeDeps(overrides: Partial<ParseDeps> = {}): ParseDeps {
  return {
    customers: CUSTOMERS,
    products: PRODUCTS,
    sendVoiceCommand: async (text) => {
      const fixture = FIXTURES[text.toLowerCase().trim()]
      if (!fixture) throw new Error(`no fixture for clause: "${text}"`)
      return fixture
    },
    ...overrides,
  }
}

describe('splitClauses', () => {
  it.each([
    ['2 kg rice, 1 Tata salt, 3 Parle-G', ['2 kg rice', '1 Tata salt', '3 Parle-G']],
    ['rice aur dal', ['rice', 'dal']],
    ['rice and dal', ['rice', 'dal']],
    ['2 kg rice + 1 soap', ['2 kg rice', '1 soap']],
    ['ek kilo cheeni', ['ek kilo cheeni']],
    ['', []],
    ['   ', []],
    ['Anand ko 500 diye', ['Anand ko 500 diye']],
    ['rice, dal, aur chai', ['rice', 'dal', 'chai']],
  ])('splits %j correctly', (input, expected) => {
    expect(splitClauses(input)).toEqual(expected)
  })
})

describe('matchSettlement', () => {
  it('treats an English credit entry with its own amount as a transaction, not a bill settlement', () => {
    expect(matchSettlement('Give Ramesh ₹300 udhaar', CUSTOMERS)).toBeNull()
    expect(matchSettlement('lend Sharma ji 200 on credit', CUSTOMERS)).toBeNull()
  })

  it.each([
    ['paid by UPI', { mode: 'upi' }],
    ['UPI se', { mode: 'upi' }],
    ['cash', { mode: 'cash' }],
    ['paid by cash', { mode: 'cash' }],
    ["put it on Sharma ji's account", { mode: 'udhaar', customerName: 'Sharma ji' }],
    ['Sharma ji ke khate mein', { mode: 'udhaar', customerName: 'Sharma ji' }],
    ['cash 200 rest on credit', { mode: 'cash', splitAmount: 200 }],
    ['cash 200 baaki khate mein', { mode: 'cash', splitAmount: 200 }],
  ] as const)('matches %j', (clause, expected) => {
    expect(matchSettlement(clause, CUSTOMERS)).toMatchObject(expected)
  })

  it.each(['2 kg rice', '1 tata salt', '3 parle-g'])('does not match an item clause: %s', (clause) => {
    expect(matchSettlement(clause, CUSTOMERS)).toBeNull()
  })
})

describe('matchNavigation', () => {
  it.each([
    ['open khata', '/khata'],
    ['show khata', '/khata'],
    ['open stock', '/stock'],
    ['open reports', '/reports'],
    ['open hisaab', '/reports'],
    ['open billing', '/'],
    ['open activity', '/activity'],
    ['open settings', '/settings'],
    ['show Sharma ji', '/khata/c2'],
    ['Who owes me money?', '/khata'],
    ['kaun kaun baaki hai', '/khata'],
    ['Show low-stock items', '/stock'],
  ])('routes %j to %s', (clause, to) => {
    expect(matchNavigation(clause, CUSTOMERS)).toEqual({ to })
  })

  it('does not match a plain item clause', () => {
    expect(matchNavigation('2 kg rice', CUSTOMERS)).toBeNull()
  })
})

describe('matchReorder', () => {
  it.each(['make the order list', 'order list banao', 'reorder now'])('matches %s', (clause) => {
    expect(matchReorder(clause)).toBe(true)
  })
  it('does not match an unrelated clause', () => {
    expect(matchReorder('2 kg rice')).toBe(false)
  })
})

describe('matchReminder', () => {
  it('extracts the threshold', () => {
    expect(matchReminder('remind everyone who owes more than 1000')).toEqual({ threshold: 1000 })
  })
  it('defaults to 1000 with no number', () => {
    expect(matchReminder('remind Sharma ji')).toEqual({ threshold: 1000 })
  })
  it('does not match an unrelated clause', () => {
    expect(matchReminder('2 kg rice')).toBeNull()
  })
})

describe('parseCommand', () => {
  it('adds a single confident item to the bill', async () => {
    const outcomes = await parseCommand('2 kg rice', makeDeps())
    expect(outcomes).toHaveLength(1)
    expect(outcomes[0]).toMatchObject({ type: 'bill_line', line: { itemName: 'rice', qty: 2, unit: 'kg', total: 100 } })
  })

  it('builds a multi-item bill from one dictated sentence', async () => {
    const outcomes = await parseCommand('2 kg rice, 1 Tata salt, 3 Parle-G', makeDeps())
    expect(outcomes).toHaveLength(3)
    expect(outcomes.every((o) => o.type === 'bill_line')).toBe(true)
  })

  it('computes total from the product catalogue when amount is not stated', async () => {
    const outcomes = await parseCommand('1 tata salt', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'bill_line', line: { total: 22, unitPrice: 22 } })
  })

  it('uses a stated amount over the catalogue price', async () => {
    const outcomes = await parseCommand('2 kilo cheeni 90 rupaye mein becha', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'bill_line', line: { total: 90, unitPrice: 45 } })
  })

  it('flags a low-confidence item as unclear with candidates', async () => {
    const outcomes = await parseCommand('ek tel', makeDeps())
    expect(outcomes[0].type).toBe('unclear')
  })

  it('treats unknown gibberish as a backend outcome, not a bill line', async () => {
    const outcomes = await parseCommand('xyz gibberish qwerty', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'backend', result: { status: 'failed' } })
  })

  it('commits give_udhaar through the real backend call, not the bill', async () => {
    const outcomes = await parseCommand('Ramesh ko 500 rupaye udhaar diye', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'backend', result: { status: 'saved' } })
  })

  it('commits receive_udhaar through the real backend call', async () => {
    const outcomes = await parseCommand('Gupta ji ne 500 diye', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'backend', result: { status: 'saved' } })
  })

  it('commits an expense through the real backend call', async () => {
    const outcomes = await parseCommand('bijli ka bill 1200 rupaye bhara', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'backend', result: { status: 'saved' } })
  })

  it('commits a stock update through the real backend call', async () => {
    const outcomes = await parseCommand('10 packet maggi stock mein aaye', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'backend', result: { status: 'saved' } })
  })

  it('answers a summary query through the real backend call', async () => {
    const outcomes = await parseCommand('aaj kitna kamaya', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'backend', result: { status: 'query' } })
  })

  it('answers a stock query through the real backend call', async () => {
    const outcomes = await parseCommand('cheeni kitni bachi hai', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'backend', result: { status: 'query' } })
  })

  it('recognises a settlement instruction without calling the backend', async () => {
    const outcomes = await parseCommand('paid by UPI', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'settlement', choice: { mode: 'upi' } })
  })

  it('recognises a split settlement', async () => {
    const outcomes = await parseCommand('cash 200 rest on credit', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'settlement', choice: { mode: 'cash', splitAmount: 200 } })
  })

  it('recognises navigation without calling the backend', async () => {
    const outcomes = await parseCommand('open khata', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'navigate', to: '/khata' })
  })

  it('recognises a reorder instruction', async () => {
    const outcomes = await parseCommand('make the order list', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'reorder' })
  })

  it('recognises a reminder instruction', async () => {
    const outcomes = await parseCommand('remind everyone who owes more than 1000', makeDeps())
    expect(outcomes[0]).toMatchObject({ type: 'reminder', threshold: 1000 })
  })

  it('handles a mixed multi-item + settle sentence in one go', async () => {
    const outcomes = await parseCommand('2 kg rice, 1 Tata salt, paid by UPI', makeDeps())
    expect(outcomes.map((o) => o.type)).toEqual(['bill_line', 'bill_line', 'settlement'])
  })
})
