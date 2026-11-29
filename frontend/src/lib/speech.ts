import type { ReplyLanguage } from '@/stores/settingsStore'

/** "₹1,646" reads as "Indian rupee sign one six four six" in most voices. */
export function toSpeakable(text: string, language: ReplyLanguage): string {
  const word = language === 'en' ? 'rupees' : 'rupaye'
  return text.replace(/(-?)₹\s?(\d+(?:,\d+)*(?:\.\d+)?)/g, (_, sign: string, n: string) => `${sign ? 'minus ' : ''}${n.replace(/,/g, '')} ${word}`)
}

/** Reads a reply aloud with the browser's built-in voices - nothing leaves the device. */
export function speak(text: string, language: ReplyLanguage): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  const lang = language === 'en' ? 'en-IN' : 'hi-IN'
  const utterance = new SpeechSynthesisUtterance(toSpeakable(text, language))
  utterance.lang = lang
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === lang)
  if (voice) utterance.voice = voice
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
}
