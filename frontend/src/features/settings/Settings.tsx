import { useOutletContext } from 'react-router-dom'
import type { ShellContext } from '@/components/AppLayout'
import { Button } from '@/components/Button'
import { TextField } from '@/components/TextField'
import { useAuth } from '@/hooks/useAuth'
import { useCustomers } from '@/hooks/useCustomers'
import { useProducts } from '@/hooks/useProducts'
import { resetDemoData } from '@/lib/api'
import { useSettingsStore, type ReplyLanguage, type TextSize, type ThemePreference } from '@/stores/settingsStore'
import { useSnackbarStore } from '@/stores/snackbarStore'

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-rule py-3 last:border-0">
      <div className="flex flex-col">
        <span className="text-label">{label}</span>
        {hint && <span className="text-caption text-text-muted">{hint}</span>}
      </div>
      {children}
    </div>
  )
}

function SegButtons<T extends string>({ value, options, onChange }: { value: T; options: T[]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`tap-min rounded-(--radius-control) border px-2.5 py-1 text-caption ${
            value === opt ? 'border-action bg-action text-action-foreground' : 'border-rule bg-surface text-text-secondary'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <Button variant={on ? 'primary' : 'secondary'} size="sm" onClick={onClick}>
      {on ? 'On' : 'Off'}
    </Button>
  )
}

export function Settings() {
  const { ready } = useOutletContext<ShellContext>()
  const { shop } = useAuth()
  const { customers } = useCustomers(ready)
  const { products } = useProducts(ready)
  const show = useSnackbarStore((s) => s.show)
  const s = useSettingsStore()

  async function exportData() {
    const blob = new Blob([JSON.stringify({ customers, products }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'sati-data.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function doReset() {
    await resetDemoData()
    show('Demo data reset.')
    window.location.reload()
  }

  return (
    <div className="flex flex-col gap-6 pb-2">
      <section className="flex flex-col rounded-(--radius-panel) border border-rule px-4">
        <Row label="Theme">
          <SegButtons<ThemePreference> value={s.theme} options={['light', 'dark', 'system']} onChange={s.setTheme} />
        </Row>
        <Row label="Text size">
          <SegButtons<TextSize> value={s.textSize} options={['S', 'M', 'L', 'XL']} onChange={s.setTextSize} />
        </Row>
        <Row label="High contrast">
          <Toggle on={s.highContrast} onClick={() => s.setHighContrast(!s.highContrast)} />
        </Row>
      </section>

      <section className="flex flex-col rounded-(--radius-panel) border border-rule px-4">
        <Row label="Auto-run dictated commands" hint="Runs automatically after dictation pauses">
          <Toggle on={s.autoRunEnabled} onClick={() => s.setAutoRunEnabled(!s.autoRunEnabled)} />
        </Row>
        <Row label="Auto-run delay (ms)">
          <TextField
            type="number"
            value={s.autoRunDelayMs}
            onChange={(e) => s.setAutoRunDelayMs(Number(e.target.value) || 1200)}
            className="w-24"
          />
        </Row>
        <Row label="Confirmation limit (₹)" hint="Settling above this asks to confirm">
          <TextField
            type="number"
            value={s.confirmationLimit}
            onChange={(e) => s.setConfirmationLimit(Number(e.target.value) || 2000)}
            className="w-24"
          />
        </Row>
        <Row label="Reply language" hint="Language Sati answers in">
          <SegButtons<ReplyLanguage> value={s.replyLanguage} options={['hinglish', 'hi', 'en']} onChange={s.setReplyLanguage} />
        </Row>
        <Row label="Read replies aloud" hint="Uses this device's built-in voice">
          <Toggle on={s.soundEnabled} onClick={() => s.setSoundEnabled(!s.soundEnabled)} />
        </Row>
      </section>

      <section className="flex flex-col rounded-(--radius-panel) border border-rule px-4">
        <Row label="Shop" hint={shop?.language}>
          <span className="text-label">{shop?.name ?? '—'}</span>
        </Row>
      </section>

      <section className="flex flex-col gap-3 rounded-(--radius-panel) border border-rule p-4">
        <h2 className="text-label font-medium text-text-secondary">Data</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exportData}>
            Export data (JSON)
          </Button>
          <Button variant="danger" onClick={doReset}>
            Reset demo data
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-(--radius-panel) border border-rule p-4">
        <h2 className="text-label font-medium text-text-secondary">Keyboard shortcuts</h2>
        <ul className="flex flex-col gap-1 text-caption text-text-secondary">
          <li>/ — focus the command bar</li>
          <li>Esc — close or clear</li>
          <li>Ctrl/Cmd+Z — undo</li>
        </ul>
      </section>

      <section className="rounded-(--radius-panel) border border-rule p-4 text-caption text-text-muted">
        Sati — a voice-first assistant for Kirana shops. Dictation is handled by your own keyboard/voice tools; Sati
        reads the text and runs the command.
      </section>
    </div>
  )
}
