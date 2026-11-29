import { useCallback, useEffect, useState } from 'react'
import { getDashboardSummary, getVoiceHistory } from '@/lib/api'
import type { DashboardSummary, VoiceLog } from '@/types'

export function useDashboard(ready: boolean, refreshKey = 0) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [history, setHistory] = useState<VoiceLog[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const [summaryData, historyData] = await Promise.all([
      getDashboardSummary(),
      getVoiceHistory(8),
    ])
    setSummary(summaryData)
    setHistory(historyData)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (ready) refresh()
  }, [ready, refreshKey, refresh])

  return { summary, history, loading, refresh }
}
