import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { VoiceCommandResult } from '@/types'

const STATUS_LABEL: Record<string, string> = {
  saved: 'Saved',
  needs_confirmation: 'Confirm karo',
  query: 'Jawaab',
  failed: 'Samajh nahi aaya',
}

function speak(text: string) {
  if (!('speechSynthesis' in window)) return
  const utterance = new SpeechSynthesisUtterance(text)
  const voices = speechSynthesis.getVoices()
  const hindiVoice = voices.find((v) => v.lang?.toLowerCase().startsWith('hi'))
  if (hindiVoice) utterance.voice = hindiVoice
  speechSynthesis.speak(utterance)
}

export function ReplyCard({
  result,
  onConfirm,
  onUndo,
}: {
  result: VoiceCommandResult | null
  onConfirm: () => void
  onUndo: () => void
}) {
  useEffect(() => {
    if (result?.speak) speak(result.reply_text)
  }, [result])

  return (
    <AnimatePresence>
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
        >
          <Card className="border-border/80 bg-brand-soft shadow-soft">
            <CardContent className="flex flex-col gap-3 pt-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium tracking-wide text-ink-muted uppercase">
                  {STATUS_LABEL[result.status] ?? result.status}
                </span>
                {result.warning === 'stock_negative' && (
                  <span className="text-xs text-warning">Stock negative ho gaya</span>
                )}
              </div>
              <p className="text-base">{result.reply_text}</p>
              <div className="flex gap-2">
                {result.status === 'needs_confirmation' && (
                  <Button size="sm" onClick={onConfirm}>
                    Confirm karo
                  </Button>
                )}
                {result.status === 'saved' && (
                  <Button size="sm" variant="outline" onClick={onUndo}>
                    Undo karo
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
