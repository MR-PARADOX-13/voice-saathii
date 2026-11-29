/** WCAG 2.1 relative luminance / contrast ratio, used to validate the token table. */
export function relativeLuminance(hex: string): number {
  const c = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
  const f = (v: number) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
  const [R, G, B] = [r, g, b].map(f)
  return 0.2126 * R + 0.7152 * G + 0.0722 * B
}

export function contrastRatio(a: string, b: string): number {
  const l1 = relativeLuminance(a)
  const l2 = relativeLuminance(b)
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (hi + 0.05) / (lo + 0.05)
}

// Mirrors the hex values in ./tokens.css — jsdom can't run Tailwind's
// @theme build step, so the contrast test checks this literal copy;
// keep both in sync when a colour token changes.
export const lightTokens = {
  bg: '#f8f5eb',
  surface: '#fffdf6',
  text: '#211e18',
  textSecondary: '#6b6458',
  textMuted: '#746d61',
  action: '#f5c542',
  actionForeground: '#211e18',
  owed: '#b03a2e',
  owedSoft: '#f7e7e2',
  received: '#2f7a3d',
  receivedSoft: '#e8f1e4',
  link: '#2b5c8a',
  warning: '#8f5700',
  warningSoft: '#fbeedc',
  creditGiven: '#1a6d62',
  creditGivenSoft: '#e3f1ef',
  creditReceived: '#6b4c9a',
  creditReceivedSoft: '#eee8f5',
  owedCard: '#b03a2e',
  receivedCard: '#2f7a3d',
  creditGivenCard: '#1a6d62',
  creditReceivedCard: '#6b4c9a',
  white: '#ffffff',
}

export const darkTokens = {
  bg: '#15130f',
  surface: '#1e1b16',
  text: '#efe8da',
  textSecondary: '#b3aa9a',
  textMuted: '#8c8474',
  action: '#f2b400',
  actionForeground: '#1c1a17',
  owed: '#e36a60',
  owedSoft: '#3a211e',
  received: '#4cb57f',
  receivedSoft: '#1c2b22',
  link: '#7fa8d1',
  warning: '#e89a4c',
  warningSoft: '#3a2a16',
  creditGiven: '#45b3a4',
  creditGivenSoft: '#16302c',
  creditReceived: '#b093d6',
  creditReceivedSoft: '#2c2438',
  owedCard: '#b03a2e',
  receivedCard: '#2f7a3d',
  creditGivenCard: '#1a6d62',
  creditReceivedCard: '#6b4c9a',
  white: '#ffffff',
}

export type TokenSet = typeof lightTokens

/** Every text/background pair actually used in the UI, checked at WCAG AA (4.5:1). */
export const TEXT_PAIRS: [keyof TokenSet, keyof TokenSet][] = [
  ['text', 'bg'],
  ['text', 'surface'],
  ['textSecondary', 'bg'],
  ['textSecondary', 'surface'],
  ['textMuted', 'bg'],
  ['textMuted', 'surface'],
  ['actionForeground', 'action'],
  ['owed', 'bg'],
  ['owed', 'surface'],
  ['owed', 'owedSoft'],
  ['received', 'bg'],
  ['received', 'surface'],
  ['received', 'receivedSoft'],
  ['link', 'bg'],
  ['link', 'surface'],
  ['warning', 'bg'],
  ['warning', 'surface'],
  ['warning', 'warningSoft'],
  ['creditGiven', 'bg'],
  ['creditGiven', 'surface'],
  ['creditGiven', 'creditGivenSoft'],
  ['creditReceived', 'bg'],
  ['creditReceived', 'surface'],
  ['creditReceived', 'creditReceivedSoft'],
  // The four Reports stat cards print white text directly on a saturated
  // brand colour (no soft-tint variant there), so that pairing needs its
  // own AA check too.
  ['white', 'owedCard'],
  ['white', 'receivedCard'],
  ['white', 'creditGivenCard'],
  ['white', 'creditReceivedCard'],
]
