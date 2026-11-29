import { describe, expect, it } from 'vitest'
import { TEXT_PAIRS, contrastRatio, darkTokens, lightTokens } from './contrast'

const WCAG_AA = 4.5

describe('token contrast (WCAG AA, 4.5:1)', () => {
  it.each(TEXT_PAIRS)('light: %s on %s', (fg, bg) => {
    const ratio = contrastRatio(lightTokens[fg], lightTokens[bg])
    expect(ratio).toBeGreaterThanOrEqual(WCAG_AA)
  })

  it.each(TEXT_PAIRS)('dark: %s on %s', (fg, bg) => {
    const ratio = contrastRatio(darkTokens[fg], darkTokens[bg])
    expect(ratio).toBeGreaterThanOrEqual(WCAG_AA)
  })
})
