import { useEffect, useState } from 'react'

export type HealthStatus = 'checking' | 'up' | 'down'

/** Polls the backend's own /health check so the header's connection dot
 * reflects real Postgres reachability, never a hardcoded "always green". */
export function useHealth(intervalMs = 15000): HealthStatus {
  const [status, setStatus] = useState<HealthStatus>('checking')

  useEffect(() => {
    let cancelled = false

    async function check() {
      try {
        const res = await fetch('/health')
        const body = await res.json().catch(() => null)
        if (!cancelled) setStatus(res.ok && body?.database === 'up' ? 'up' : 'down')
      } catch {
        if (!cancelled) setStatus('down')
      }
    }

    check()
    const timer = window.setInterval(check, intervalMs)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [intervalMs])

  return status
}
