import { BookOpen, ChartBar, ClockCounterClockwise, Gear, Package, Receipt, Storefront } from '@phosphor-icons/react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'

const PRIMARY = [
  { to: '/', label: 'Bill', icon: Receipt, end: true },
  { to: '/khata', label: 'Khata', icon: BookOpen, end: false },
  { to: '/stock', label: 'Stock', icon: Package, end: false },
  { to: '/reports', label: 'Reports', icon: ChartBar, end: false },
]

const SECONDARY = [
  { to: '/activity', label: 'Activity', icon: ClockCounterClockwise },
  { to: '/settings', label: 'Settings', icon: Gear },
]

export function SideNav({ shopName }: { shopName: string }) {
  return (
    <nav
      aria-label="Main"
      className="hidden w-56 shrink-0 flex-col border-r border-rule bg-surface px-3 py-4 lg:flex"
    >
      <div className="flex items-center gap-2 px-2 pb-4">
        <Storefront size={20} weight="bold" className="text-action" aria-hidden />
        <span className="truncate text-label font-medium">{shopName}</span>
      </div>

      <ul className="flex flex-col gap-1">
        {PRIMARY.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'tap-min flex items-center gap-3 rounded-(--radius-control) px-3 py-2 text-label transition-colors duration-(--motion-fast)',
                  isActive ? 'bg-bg text-text' : 'text-text-secondary hover:bg-bg hover:text-text',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={22} weight={isActive ? 'duotone' : 'bold'} color={isActive ? 'var(--color-action)' : undefined} />
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>

      <ul className="mt-auto flex flex-col gap-1 border-t border-rule pt-3">
        {SECONDARY.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                cn(
                  'tap-min flex items-center gap-3 rounded-(--radius-control) px-3 py-2 text-label transition-colors duration-(--motion-fast)',
                  isActive ? 'bg-bg text-text' : 'text-text-secondary hover:bg-bg hover:text-text',
                )
              }
            >
              <Icon size={20} weight="bold" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
