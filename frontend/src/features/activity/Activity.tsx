import { useOutletContext } from 'react-router-dom'
import type { ShellContext } from '@/components/AppLayout'
import { Button } from '@/components/Button'
import { Skeleton } from '@/components/Skeleton'
import { useDashboard } from '@/hooks/useDashboard'
import { useVoiceHistory } from '@/hooks/useVoiceHistory'
import { formatAmount } from '@/components/Amount'
import { undoLastVoiceCommand } from '@/lib/api'
import { useSnackbarStore } from '@/stores/snackbarStore'

const STATUS_TONE: Record<string, string> = {
  saved: 'text-received',
  needs_confirmation: 'text-warning',
  query: 'text-text-secondary',
  failed: 'text-owed',
  undone: 'text-text-muted',
}

const STATUS_DOT: Record<string, string> = {
  saved: 'bg-received',
  needs_confirmation: 'bg-warning',
  query: 'bg-text-muted',
  failed: 'bg-owed',
  undone: 'bg-text-muted',
}

/** A small hand-rolled illustration (no image asset/dependency) for the
 * empty state - a clock and a notepad, in the app's own warm palette. */
function EmptyActivityIllustration() {
  return (
    <svg width="160" height="160" viewBox="0 0 96 96" aria-hidden>
      <circle cx="48" cy="48" r="44" fill="var(--color-warning-soft)" />
      <rect x="30" y="34" width="26" height="34" rx="3" fill="var(--color-surface)" stroke="var(--color-rule)" strokeWidth="1.5" />
      <path d="M36 42h14M36 48h14M36 54h9" stroke="var(--color-rule)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="62" cy="56" r="16" fill="var(--color-action)" stroke="var(--color-surface)" strokeWidth="2.5" />
      <path d="M62 48v8l6 4" stroke="var(--color-action-foreground)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  )
}

const RELATIVE = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

function timeAgo(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (minutes < 60) return RELATIVE.format(-minutes, 'minute')
  if (minutes < 60 * 24) return RELATIVE.format(-Math.round(minutes / 60), 'hour')
  return RELATIVE.format(-Math.round(minutes / 1440), 'day')
}

export function Activity() {
  const { ready, refreshKey } = useOutletContext<ShellContext>()
  const { history, loading, refresh } = useVoiceHistory(ready, refreshKey)
  const { summary } = useDashboard(ready, refreshKey)
  const show = useSnackbarStore((s) => s.show)

  async function undoMostRecent() {
    await undoLastVoiceCommand()
    show('Undone.')
    refresh()
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-3 pt-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    )
  }

  const sold = summary?.sales_total ?? 0
  const spent = summary?.expenses_total ?? 0

  return (
    <div className="grid grid-cols-1 gap-6 pb-2 lg:grid-cols-2">
      <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
        <EmptyActivityIllustration />
        <p className="text-body font-medium text-text">
          {sold === 0 && spent === 0 ? 'No transactions done today' : `Today: ${formatAmount(sold)} sold, ${formatAmount(spent)} spent`}
        </p>
        {history.length === 0 && <p className="text-caption text-text-muted">What you say or type will show up here.</p>}
      </div>

      {history.length > 0 && (
        <div className="relative flex flex-col gap-3 pl-6">
          <div className="absolute top-2 bottom-2 left-[5px] w-px bg-rule" aria-hidden />
          {history.map((log, i) => (
            <div
              key={log.id}
              className="relative flex items-center justify-between gap-3 rounded-(--radius-panel) border border-rule bg-surface px-4 py-3 shadow-[var(--shadow-card)]"
            >
              <span
                className={`absolute top-1/2 -left-6 size-2.5 -translate-y-1/2 rounded-full ring-4 ring-bg ${STATUS_DOT[log.status ?? ''] ?? 'bg-text-muted'}`}
                aria-hidden
              />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-body font-medium">{log.raw_text}</span>
                <span className="text-caption text-text-secondary">
                  {timeAgo(log.created_at)}
                  <span className={`pl-2 ${STATUS_TONE[log.status ?? ''] ?? 'text-text-muted'}`}>{log.status}</span>
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {i === 0 && log.status === 'saved' && (
                  <Button variant="ghost" size="sm" onClick={undoMostRecent}>
                    Undo
                  </Button>
                )}
                <span className="rounded-full bg-text-secondary px-2.5 py-0.5 text-caption text-surface tabular-nums">
                  {new Date(log.created_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
