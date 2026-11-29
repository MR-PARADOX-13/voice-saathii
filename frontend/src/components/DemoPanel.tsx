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

export function DemoPanel({
  onRunCommand,
  open,
  setOpen,
}: {
  onRunCommand: (text: string) => void
  open: boolean
  setOpen: (open: boolean) => void
}) {
  const show = useSnackbarStore((s) => s.show)
  const theme = useSettingsStore((s) => s.theme)
  const setTheme = useSettingsStore((s) => s.setTheme)

  async function doReset() {
    await resetDemoData()
    show('Demo data reset.')
    setOpen(false)
    window.location.reload()
  }

  return (
    <>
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
