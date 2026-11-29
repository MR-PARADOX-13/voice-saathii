import { useCallback, useEffect, useState } from 'react'
import { getVoiceHistory } from '@/lib/api'
import type { VoiceLog } from '@/types'

export function useVoiceHistory(ready: boolean, refreshKey = 0) {
  const [history, setHistory] = useState<VoiceLog[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const data = await getVoiceHistory(30)
    setHistory(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (ready) refresh()
  }, [ready, refreshKey, refresh])

  return { history, loading, refresh }
}
