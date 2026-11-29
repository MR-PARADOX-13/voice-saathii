import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Flask } from '@phosphor-icons/react'
import { Button } from '@/components/Button'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/Sheet'
import { resetDemoData } from '@/lib/api'
import { useSettingsStore } from '@/stores/settingsStore'
import { useSnackbarStore } from '@/stores/snackbarStore'

const SAMPLE_COMMANDS = [
  '2 kilo cheeni 90 rupaye mein becha',
  'Ramesh ko 500 rupaye udhaar diye',
  'bijli ka bill 1200 rupaye bhara',
  '10 packet maggi stock mein aaye',
  'aaj kitna kamaya',
  'cheeni kitni bachi hai',
  'open khata',
  'make the order list',
]

export function DemoPanel({ onRunCommand }: { onRunCommand: (text: string) => void }) {
  const [searchParams] = useSearchParams()
  const [open, setOpen] = useState(false)
  const show = useSnackbarStore((s) => s.show)
  const theme = useSettingsStore((s) => s.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)

  if (searchParams.get('demo') === '0') return null

  async function doReset() {
    await resetDemoData()
    show('Demo data reset.')
    setOpen(false)
    window.location.reload()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="tap-min fixed bottom-20 left-4 z-30 flex items-center gap-2 rounded-(--radius-control) border border-rule bg-surface px-3 py-2 text-label shadow-none lg:bottom-4"
      >
        <Flask size={18} weight="bold" className="text-action" />
        Demo
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Demo panel</SheetTitle>
          </SheetHeader>

          <div className="flex flex-col gap-3">
            <div>
              <h3 className="pb-2 text-caption text-text-muted">Sample commands</h3>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    onClick={() => {
                      onRunCommand(cmd)
                      setOpen(false)
                    }}
                    className="rounded-(--radius-control) border border-rule bg-bg px-2.5 py-1.5 text-caption"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 border-t border-rule pt-3">
              <Button variant="secondary" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                Theme: {theme}
              </Button>
              <Button variant="danger" onClick={doReset}>
                Reset demo data
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
