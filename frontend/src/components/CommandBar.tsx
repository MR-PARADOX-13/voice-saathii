import { useEffect, useRef, useState } from 'react'
import { PaperPlaneTilt } from '@phosphor-icons/react'
import { Button } from '@/components/Button'
import { TextField } from '@/components/TextField'
import { useSettingsStore } from '@/stores/settingsStore'

// Dictation (Wispr Flow or any speech-to-text) inserts whole words/phrases in
// one input event; a human typing does it one keystroke at a time.
const DICTATION_CHUNK_THRESHOLD = 4

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}

export function CommandBar({ onSubmit }: { onSubmit: (text: string) => void }) {
  const [text, setText] = useState('')
  const autoRunEnabled = useSettingsStore((s) => s.autoRunEnabled)
  const autoRunDelayMs = useSettingsStore((s) => s.autoRunDelayMs)
  const inputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<number | undefined>(undefined)
  const lastLenRef = useRef(0)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === '/' && document.activeElement !== inputRef.current && !isEditableTarget(e.target)) {
        e.preventDefault()
        inputRef.current?.focus()
      } else if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        setText('')
        inputRef.current?.blur()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  function clearPending() {
    window.clearTimeout(timerRef.current)
    timerRef.current = undefined
  }

  function submit(value: string) {
    clearPending()
    const trimmed = value.trim()
    if (!trimmed) return
    onSubmit(trimmed)
    setText('')
    lastLenRef.current = 0
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value
    const delta = value.length - lastLenRef.current
    lastLenRef.current = value.length
    setText(value)

    if (delta >= DICTATION_CHUNK_THRESHOLD) {
      clearPending()
      if (autoRunEnabled) {
        timerRef.current = window.setTimeout(() => submit(value), autoRunDelayMs)
      }
    } else {
      clearPending()
    }
  }

  return (
    <div className="flex gap-2">
      <TextField
        ref={inputRef}
        value={text}
        onChange={handleChange}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit(text)
        }}
        placeholder="Type or dictate: 2 kg rice, paid by UPI"
        aria-label="Command"
        className="h-(--size-tap-primary) flex-1 text-body"
      />
      <Button variant="primary" size="primary" onClick={() => submit(text)} disabled={!text.trim()} aria-label="Send">
        <PaperPlaneTilt size={20} weight="bold" />
      </Button>
    </div>
  )
}
