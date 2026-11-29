import { lazy, Suspense, useState } from 'react'
import { Header } from '@/components/Header'
import { LowStockList } from '@/components/LowStockList'
import { RecentHistory } from '@/components/RecentHistory'
import { ReplyCard } from '@/components/ReplyCard'
import { StatsGrid } from '@/components/StatsGrid'
import { Skeleton } from '@/components/ui/skeleton'
import { TopDebtors } from '@/components/TopDebtors'
import { VoiceInputCard } from '@/components/VoiceInputCard'
import { useAuth } from '@/hooks/useAuth'

// Recharts is the single largest dependency in the bundle; split it out
// of the main chunk since the chart isn't needed for first paint.
const WeeklyChart = lazy(() => import('@/components/WeeklyChart').then((m) => ({ default: m.WeeklyChart })))
import { useDashboard } from '@/hooks/useDashboard'
import { confirmVoiceCommand, undoLastVoiceCommand } from '@/lib/api'
import type { VoiceCommandResult } from '@/types'

export function Dashboard() {
  const { shop, ready } = useAuth()
  const { summary, history, loading, refresh } = useDashboard(ready)
  const [lastResult, setLastResult] = useState<VoiceCommandResult | null>(null)

  function handleResult(result: VoiceCommandResult) {
    setLastResult(result)
    if (result.status === 'saved') refresh()
  }

  async function handleConfirm() {
    if (!lastResult) return
    const result = await confirmVoiceCommand(lastResult.log_id)
    setLastResult(result)
    if (result.status === 'saved') refresh()
  }

  async function handleUndo() {
    await undoLastVoiceCommand()
    setLastResult(null)
    refresh()
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-10">
      <Header shopName={shop?.name ?? 'Sharma Kirana Store'} />

      <div className="flex flex-col gap-4">
        <VoiceInputCard onResult={handleResult} />
        <ReplyCard result={lastResult} onConfirm={handleConfirm} onUndo={handleUndo} />

        {loading || !summary ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-lg" />
            ))}
          </div>
        ) : (
          <>
            <StatsGrid summary={summary} />
            <Suspense fallback={<Skeleton className="h-48 rounded-lg" />}>
              <WeeklyChart data={summary.last_7_days} />
            </Suspense>
            <LowStockList items={summary.low_stock} />
            <TopDebtors debtors={summary.top_debtors} />
          </>
        )}

        <RecentHistory history={history} />
      </div>
    </div>
  )
}
