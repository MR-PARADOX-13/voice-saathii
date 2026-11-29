import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { VoiceLog } from '@/types'

const STATUS_BADGE: Record<string, string> = {
  saved: 'bg-brand-soft text-brand',
  needs_confirmation: 'bg-accent-warm-soft text-accent-foreground',
  query: 'bg-secondary text-secondary-foreground',
  failed: 'bg-destructive/10 text-destructive',
  undone: 'bg-muted text-muted-foreground',
}

export function RecentHistory({ history }: { history: VoiceLog[] }) {
  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-ink-muted">Recent voice commands</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 pt-0">
        {history.length === 0 && <p className="text-sm text-ink-muted">Abhi tak koi voice command nahi</p>}
        {history.map((log) => (
          <div key={log.id} className="flex items-center justify-between gap-3 border-b border-border py-1.5 text-sm last:border-0">
            <span className="truncate">{log.raw_text}</span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${STATUS_BADGE[log.status ?? ''] ?? 'bg-muted text-muted-foreground'}`}
            >
              {log.status}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
