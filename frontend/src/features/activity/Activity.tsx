import { useOutletContext } from 'react-router-dom'
import { ClockCounterClockwise } from '@phosphor-icons/react'
import type { ShellContext } from '@/components/AppLayout'
import { Button } from '@/components/Button'
import { Skeleton } from '@/components/Skeleton'
import { useVoiceHistory } from '@/hooks/useVoiceHistory'
import { undoLastVoiceCommand } from '@/lib/api'
import { useSnackbarStore } from '@/stores/snackbarStore'

const STATUS_TONE: Record<string, string> = {
  saved: 'text-received',
  needs_confirmation: 'text-warning',
  query: 'text-text-secondary',
  failed: 'text-owed',
  undone: 'text-text-muted',
}

export function Activity() {
  const { ready, refreshKey } = useOutletContext<ShellContext>()
  const { history, loading, refresh } = useVoiceHistory(ready, refreshKey)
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

  return (
    <div className="flex flex-col gap-4 pt-4">
      <h1 className="text-title font-medium">Activity</h1>

      {history.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-(--radius-panel) border border-dashed border-rule py-12 text-center">
          <ClockCounterClockwise size={32} weight="bold" className="text-text-muted" />
          <p className="text-body text-text-secondary">Nothing run yet</p>
        </div>
      ) : (
        <div className="flex flex-col">
          {history.map((log, i) => (
            <div key={log.id} className="flex items-center justify-between gap-3 border-b border-rule py-2.5 last:border-0">
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-label">{log.raw_text}</span>
                <span className="text-caption text-text-muted">{new Date(log.created_at).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className={`text-caption ${STATUS_TONE[log.status ?? ''] ?? 'text-text-muted'}`}>{log.status}</span>
                {i === 0 && log.status === 'saved' && (
                  <Button variant="ghost" size="sm" onClick={undoMostRecent}>
                    Undo
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
