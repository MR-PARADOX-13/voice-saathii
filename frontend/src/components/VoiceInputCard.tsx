import { Mic } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { sendVoiceCommand } from '@/lib/api'
import type { VoiceCommandResult } from '@/types'

const EXAMPLE_COMMANDS = [
  '2 kilo cheeni 90 rupaye mein becha',
  'Ramesh ko 500 rupaye udhaar diye',
  'bijli ka bill 1200 rupaye bhara',
  '10 packet maggi stock mein aaye',
  'aaj kitna kamaya',
  'cheeni kitni bachi hai',
]

// Minimal shape for the Web Speech API, which TypeScript's DOM lib doesn't
// ship types for (it's non-standard, Chromium-only via the webkit prefix).
interface SpeechRecognitionLike extends EventTarget {
  lang: string
  interimResults: boolean
  start(): void
  onresult: ((event: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
}

function getSpeechRecognition(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as Record<string, unknown>
  return (w.SpeechRecognition || w.webkitSpeechRecognition) as (new () => SpeechRecognitionLike) | null
}

export function VoiceInputCard({ onResult }: { onResult: (result: VoiceCommandResult) => void }) {
  const [text, setText] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [micSupported, setMicSupported] = useState(false)
  const recognizerRef = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => {
    const SpeechRecognitionCtor = getSpeechRecognition()
    if (!SpeechRecognitionCtor) return
    setMicSupported(true)
    const recognizer = new SpeechRecognitionCtor()
    recognizer.lang = 'hi-IN'
    recognizer.interimResults = false
    recognizer.onresult = (event) => {
      setText(event.results[0][0].transcript)
    }
    recognizer.onerror = () => setIsListening(false)
    recognizer.onend = () => setIsListening(false)
    recognizerRef.current = recognizer
  }, [])

  function startListening() {
    if (!recognizerRef.current) return
    setIsListening(true)
    recognizerRef.current.start()
  }

  async function handleSend() {
    const trimmed = text.trim()
    if (!trimmed || isSending) return
    setIsSending(true)
    try {
      const result = await sendVoiceCommand(trimmed)
      onResult(result)
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Card className="border-border/80 shadow-soft">
      <CardContent className="flex flex-col gap-3 pt-2">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Bolo ya type karo, jaise '2 kilo cheeni 90 rupaye mein becha'"
          className="min-h-20 resize-none text-base"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSend()
            }
          }}
        />
        <div className="flex gap-2">
          <Button onClick={handleSend} disabled={isSending || !text.trim()} className="h-12 flex-1 text-base">
            Bhejo
          </Button>
          {micSupported && (
            <motion.div animate={isListening ? { scale: [1, 1.08, 1] } : { scale: 1 }} transition={{ repeat: isListening ? Infinity : 0, duration: 1 }}>
              <Button
                type="button"
                variant={isListening ? 'default' : 'outline'}
                size="icon"
                aria-label="Bolo"
                className="h-12 w-12"
                onClick={startListening}
              >
                <Mic className="size-5" />
              </Button>
            </motion.div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_COMMANDS.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setText(example)}
              className="rounded-full border border-border bg-brand-soft px-3 py-1.5 text-xs text-ink-muted transition-colors hover:bg-secondary"
            >
              {example}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
