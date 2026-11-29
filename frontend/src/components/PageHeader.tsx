import { Microphone } from '@phosphor-icons/react'
import { useLocation } from 'react-router-dom'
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
export function PageHeader({ shopName, actionsRef }: { shopName: string; actionsRef: (el: HTMLDivElement | null) => void }) {
  const { pathname } = useLocation()
  const title = titleFor(pathname, shopName)
  const health = useHealth()

  const dot = health === 'up' ? 'bg-received' : health === 'down' ? 'bg-owed' : 'bg-text-muted'
  const label = health === 'up' ? 'Postgres Connected' : health === 'down' ? 'Postgres Offline' : 'Checking…'

  return (
    <div className="sticky top-0 z-10 -mx-4 mb-5 flex min-h-17 items-center justify-between gap-3 border-b border-rule bg-bg/95 px-4 py-3 backdrop-blur-sm lg:-mx-8 lg:px-10">
      <h1 className="text-title font-medium text-text">{title}</h1>
      <div ref={actionsRef} className="ml-auto flex items-center gap-3 empty:hidden" />
      <span className="inline-flex items-center gap-2 text-body text-text">
        <span className={`size-3 shrink-0 rounded-full ${dot}`} aria-hidden />
        <Microphone size={20} aria-hidden className="hidden sm:block" />
        <span className="sr-only sm:not-sr-only">{label}</span>
      </span>
    </div>
  )
}
