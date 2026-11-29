import { useState } from 'react'
import { Button } from '@/components/Button'
import { Dialog, DialogContent } from '@/components/Dialog'
import { useSettingsStore, type TextSize, type ThemePreference } from '@/stores/settingsStore'

const STEPS = [
  {
    title: 'Namaste! Sati handles billing, khata, stock and reports by voice or text.',
    body: 'Just say or type what happened: "2 kilo cheeni 90 rupaye mein becha". Sati understands Hindi, Hinglish and English.',
  },
  {
    title: 'The command bar is always at the bottom.',
    body: 'Type, or use your phone or keyboard\'s own dictation. Dictated text runs on its own after a short pause — typed text runs on Enter.',
  },
  {
    title: 'Make it yours.',
    body: 'Pick a theme and text size. You can change these later in Settings.',
  },
]

export function Welcome() {
  const seen = useSettingsStore((s) => s.welcomeSeen)
  const setSeen = useSettingsStore((s) => s.setWelcomeSeen)
  const theme = useSettingsStore((s) => s.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)
  const textSize = useSettingsStore((s) => s.textSize)
  const setTextSize = useSettingsStore((s) => s.setTextSize)
  const [step, setStep] = useState(0)

  if (seen) return null

  const finish = () => setSeen(true)
  const isLast = step === STEPS.length - 1

  return (
    <Dialog open onOpenChange={(open) => !open && finish()}>
      <DialogContent showCloseButton={false} className="sm:max-w-sm">
        <h2 className="text-heading font-medium">{STEPS[step].title}</h2>
        <p className="pt-2 text-body text-text-secondary">{STEPS[step].body}</p>

        {isLast && (
          <div className="flex flex-col gap-3 pt-4">
            <div className="flex gap-1">
              {(['light', 'dark', 'system'] as ThemePreference[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  className={`tap-min flex-1 rounded-(--radius-control) border px-2 py-1.5 text-caption ${theme === t ? 'border-action bg-action text-action-foreground' : 'border-rule bg-surface'}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="flex gap-1">
              {(['S', 'M', 'L', 'XL'] as TextSize[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTextSize(t)}
                  className={`tap-min flex-1 rounded-(--radius-control) border px-2 py-1.5 text-caption ${textSize === t ? 'border-action bg-action text-action-foreground' : 'border-rule bg-surface'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-between pt-5">
          <Button variant="ghost" onClick={finish}>
            Skip
          </Button>
          <Button variant="primary" onClick={() => (isLast ? finish() : setStep((s) => s + 1))}>
            {isLast ? 'Start billing' : 'Next'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
