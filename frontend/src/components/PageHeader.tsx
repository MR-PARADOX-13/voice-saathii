import { Microphone } from '@phosphor-icons/react'
import { useLocation } from 'react-router-dom'
import { Amount } from '@/components/Amount'
import { useDashboard } from '@/hooks/useDashboard'
import { useHealth } from '@/hooks/useHealth'

const SECTIONS: [string, string][] = [
  ['/khata', 'Khata'],
  ['/stock', 'Stock'],
  ['/reports', 'Reports'],
  ['/activity', 'Activity'],
  ['/settings', 'Settings'],
]

function titleFor(pathname: string, shopName: string): string {
  if (pathname === '/') return 'VoiceSaathi AI (Sati)'
  const section = SECTIONS.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  return section?.[1] ?? shopName
}

/** The one place a page's title and the real backend connection status are
 * shown - every top-level page drops its own <h1> in favour of this, so
 * there's a single source of truth instead of two titles stacking up.
 * Nested routes (a customer's ledger, a product's detail) still resolve to
 * their section's title, since they keep their own in-page back-link. */
export function PageHeader({
  shopName,
  actionsRef,
  ready,
  refreshKey,
}: {
  shopName: string
  actionsRef: (el: HTMLDivElement | null) => void
  ready: boolean
  refreshKey: number
}) {
  const { pathname } = useLocation()
  const title = titleFor(pathname, shopName)
  const health = useHealth()
  const { summary } = useDashboard(ready, refreshKey)

  const dot = health === 'up' ? 'bg-received' : health === 'down' ? 'bg-owed' : 'bg-text-muted'
  const label = health === 'up' ? 'Postgres Connected' : health === 'down' ? 'Postgres Offline' : 'Checking…'

  return (
    <div className="sticky top-0 z-10 -mx-4 mb-5 flex min-h-17 items-center gap-3 border-b border-rule bg-bg/95 px-4 py-3 backdrop-blur-sm lg:-mx-8 lg:px-8">
      <h1 className="min-w-0 truncate text-title font-medium text-text">{title}</h1>
      <div className="ml-auto flex shrink-0 items-center gap-3">
        <div ref={actionsRef} className="flex items-center gap-3 empty:hidden" />
        {summary && (
          <span className="hidden items-baseline gap-1.5 rounded-full bg-received-soft px-3 py-1 text-label text-text-secondary md:inline-flex">
            Today
            <Amount value={summary.sales_total} tone="received" className="font-semibold" />
          </span>
        )}
        <span className="inline-flex items-center gap-2 text-body text-text">
          <span className={`size-3 shrink-0 rounded-full ${dot}`} aria-hidden />
          <Microphone size={20} aria-hidden className="hidden lg:block" />
          <span className="sr-only lg:not-sr-only">{label}</span>
        </span>
      </div>
    </div>
  )
}
