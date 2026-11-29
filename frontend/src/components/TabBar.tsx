import { useState } from 'react'
import { BookOpen, ChartBar, ClockCounterClockwise, DotsThreeVertical, Flask, Gear, Package, Receipt } from '@phosphor-icons/react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/Sheet'

const PRIMARY = [
  { to: '/', label: 'Bill', icon: Receipt, end: true },
  { to: '/khata', label: 'Khata', icon: BookOpen, end: false },
  { to: '/stock', label: 'Stock', icon: Package, end: false },
  { to: '/reports', label: 'Reports', icon: ChartBar, end: false },
]

const MORE = [
  { to: '/activity', label: 'Activity', icon: ClockCounterClockwise },
  { to: '/settings', label: 'Settings', icon: Gear },
]

function tabClass(isActive: boolean) {
  return cn(
    'tap-min flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-caption',
    isActive ? 'text-action' : 'text-text-secondary',
  )
}

export function TabBar({ onOpenDemo }: { onOpenDemo?: () => void }) {
  const [moreOpen, setMoreOpen] = useState(false)

  return (
    <>
      <nav aria-label="Main" className="sticky bottom-0 z-20 flex border-t border-rule bg-surface lg:hidden">
        {PRIMARY.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => tabClass(isActive)}>
            {({ isActive }) => (
              <>
                <Icon size={22} weight={isActive ? 'duotone' : 'bold'} color={isActive ? 'var(--color-action)' : undefined} />
                {label}
              </>
            )}
          </NavLink>
        ))}
        <button type="button" className={tabClass(moreOpen)} onClick={() => setMoreOpen(true)}>
          <DotsThreeVertical size={22} weight="bold" />
          More
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>More</SheetTitle>
          </SheetHeader>
          <ul className="flex flex-col">
            {MORE.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={() => setMoreOpen(false)}
                  className="tap-min flex items-center gap-3 border-b border-rule py-3 text-body text-text"
                >
                  <Icon size={22} weight="bold" />
                  {label}
                </NavLink>
              </li>
            ))}
            {onOpenDemo && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false)
                    onOpenDemo()
                  }}
                  className="tap-min flex w-full items-center gap-3 py-3 text-body text-text"
                >
                  <Flask size={22} weight="bold" />
                  Demo
                </button>
              </li>
            )}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  )
}
