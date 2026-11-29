import { BookOpen, ChartBar, ClockCounterClockwise, Flask, Gear, Package, Receipt, Storefront } from '@phosphor-icons/react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'

const PRIMARY = [
  { to: '/', label: 'Bill', icon: Receipt, end: true },
  { to: '/khata', label: 'Khata', icon: BookOpen, end: false },
  { to: '/stock', label: 'Stock', icon: Package, end: false },
  { to: '/reports', label: 'Reports', icon: ChartBar, end: false },
]

const NAV_ITEM =
  'tap-min flex w-full items-center gap-3 rounded-(--radius-control) px-3 py-2.5 text-body transition-colors duration-(--motion-fast)'
const NAV_ACTIVE =
  'bg-linear-to-b from-action to-accent-orange font-medium text-action-foreground shadow-[var(--shadow-card)]'
const NAV_INACTIVE = 'text-text hover:bg-surface'

function SecondaryLink({ to, label, icon: Icon }: { to: string; label: string; icon: typeof Gear }) {
  return (
    <li>
      <NavLink to={to} className={({ isActive }) => cn(NAV_ITEM, isActive ? NAV_ACTIVE : NAV_INACTIVE)}>
        <Icon size={22} />
        {label}
      </NavLink>
    </li>
  )
}

export function SideNav({ shopName, onOpenDemo }: { shopName: string; onOpenDemo?: () => void }) {
  return (
    <nav aria-label="Main" className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col overflow-y-auto border-r border-rule bg-bg px-3 py-4 lg:flex">
      <div className="mb-6 flex items-center gap-3 rounded-(--radius-panel) bg-linear-to-b from-action to-action-hover px-3 py-3 text-action-foreground shadow-[var(--shadow-card)]">
        <Storefront size={32} weight="duotone" className="shrink-0" aria-hidden />
        <span className="text-body leading-tight font-bold">{shopName}</span>
      </div>

      <ul className="flex flex-col gap-1.5">
        {PRIMARY.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} className={({ isActive }) => cn(NAV_ITEM, isActive ? NAV_ACTIVE : NAV_INACTIVE)}>
              <Icon size={22} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>

      <ul className="mt-auto flex flex-col gap-1.5 border-t border-rule pt-3">
        <SecondaryLink to="/activity" label="Activity" icon={ClockCounterClockwise} />
        {onOpenDemo && (
          <li>
            <button type="button" onClick={onOpenDemo} className={cn(NAV_ITEM, NAV_INACTIVE)}>
              <Flask size={22} />
              Demo
            </button>
          </li>
        )}
        <SecondaryLink to="/settings" label="Settings" icon={Gear} />
      </ul>
    </nav>
  )
}
