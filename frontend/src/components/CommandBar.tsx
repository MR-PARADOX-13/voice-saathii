import { useEffect, useRef, useState } from 'react'
import { BookOpen, ChartBar, Microphone, Package, PaperPlaneTilt, Receipt, Wallet } from '@phosphor-icons/react'
import { Button } from '@/components/Button'
import { Chip } from '@/components/Chip'
import { TextField } from '@/components/TextField'
import { useSettingsStore } from '@/stores/settingsStore'
import { useSnackbarStore } from '@/stores/snackbarStore'

// Dictation (Wispr Flow or any speech-to-text) inserts whole words/phrases in
// one input event; a human typing does it one keystroke at a time.
const DICTATION_CHUNK_THRESHOLD = 4

// Each chip only fills the box; the normal submit path (parser, confirm sheet,
// backend) does the rest, so nothing here knows what a command means.
const QUICK_COMMANDS = [
  { icon: Receipt, text: 'Sell 2 kg rice' },
  { icon: Receipt, text: 'Sell 1 kg sugar' },
  { icon: Receipt, text: 'Sell 2 packets Maggi' },
  { icon: Wallet, text: 'Add ₹150 expense' },
  { icon: Wallet, text: 'Paid ₹500 for electricity' },
  { icon: BookOpen, text: 'Ramesh paid ₹200' },
  { icon: BookOpen, text: 'Give Ramesh ₹300 udhaar' },
  { icon: Package, text: 'Add 10 kg rice stock' },
  { icon: Package, text: 'Check sugar stock' },
  { icon: ChartBar, text: "Today's total sales" },
  { icon: Package, text: 'Show low-stock items' },
  { icon: BookOpen, text: 'Who owes me money?' },
]

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
}

export function CommandBar({ onSubmit }: { onSubmit: (text: string) => void }) {
  const [text, setText] = useState('')
  const autoRunEnabled = useSettingsStore((s) => s.autoRunEnabled)
  const autoRunDelayMs = useSettingsStore((s) => s.autoRunDelayMs)
  const inputRef = useRef<HTMLInputElement>(null)
  const showSnackbar = useSnackbarStore((s) => s.show)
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

  function fillQuickCommand(command: string) {
    clearPending()
    setText(command)
    lastLenRef.current = command.length
    const input = inputRef.current
    input?.focus()
    requestAnimationFrame(() => input?.setSelectionRange(command.length, command.length))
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
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <div role="group" aria-label="Suggested commands" className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-0.5 [scrollbar-width:thin]">
          {QUICK_COMMANDS.map(({ icon: Icon, text: command }) => (
            <Chip
              key={command}
              onClick={() => fillQuickCommand(command)}
              className="shrink-0 rounded-full bg-surface whitespace-nowrap text-caption text-text-secondary hover:border-accent-orange hover:bg-warning-soft hover:text-text active:scale-95"
            >
              <Icon size={16} className="text-accent-brown" aria-hidden />
              {command}
            </Chip>
          ))}
        </div>
        <p className="hidden shrink-0 items-center gap-1.5 text-label text-text xl:flex">
          <Microphone size={18} aria-hidden />
          Speak with your keyboard's mic
        </p>
      </div>
      <div className="flex gap-2">
        {/* OS/keyboard dictation types into the focused field, so the mic just focuses it. */}
        <Button
          variant="secondary"
          size="primary"
          onClick={() => {
            inputRef.current?.focus()
            showSnackbar("Now tap the mic on your keyboard and speak - Sati reads the text, it never records audio.")
          }}
          aria-label="Dictate"
          className="w-(--size-tap-primary) shrink-0 bg-bg px-0"
        >
          <Microphone size={24} weight="fill" />
        </Button>
        <div className="flex-1">
          <TextField
            ref={inputRef}
            value={text}
            onChange={handleChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit(text)
            }}
            placeholder="Type or dictate: 2 kg rice..."
            aria-label="Command"
            className="h-(--size-tap-primary) w-full text-body"
          />
        </div>
        <Button
          variant="primary"
          size="primary"
          onClick={() => submit(text)}
          disabled={!text.trim()}
          aria-label="Send"
          className="w-20 shrink-0 bg-linear-to-b from-action to-action-hover px-0 shadow-[var(--shadow-card)] disabled:opacity-60"
        >
          <PaperPlaneTilt size={24} weight="fill" />
        </Button>
      </div>
    </div>
  )
}
