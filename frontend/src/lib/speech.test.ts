import { describe, expect, it } from 'vitest'
import { toSpeakable } from './speech'

describe('toSpeakable', () => {
  it('reads rupee amounts as words in the reply language', () => {
    expect(toSpeakable('Aaj ki bikri ₹1,646, munafa -₹497.', 'hinglish')).toBe('Aaj ki bikri 1646 rupaye, munafa minus 497 rupaye.')
    expect(toSpeakable('Recorded expense of ₹150.', 'en')).toBe('Recorded expense of 150 rupees.')
  })

  it('leaves text without amounts alone', () => {
    expect(toSpeakable('Cheeni 2 kg bachi hai.', 'hi')).toBe('Cheeni 2 kg bachi hai.')
  })
})
