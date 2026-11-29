import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useOutletContext } from 'react-router-dom'
import { BookOpen, CaretRight, MagnifyingGlass, Receipt, WarningCircle } from '@phosphor-icons/react'
import type { ShellContext } from '@/components/AppLayout'
import { Amount } from '@/components/Amount'
import { Avatar } from '@/components/Avatar'
import { Chip } from '@/components/Chip'
import { Skeleton } from '@/components/Skeleton'
import { TextField } from '@/components/TextField'
import { useCustomers } from '@/hooks/useCustomers'
import { isOverdue } from '@/lib/format'

type Filter = 'all' | 'owes' | 'overdue'

export function Khata() {
  const { ready, refreshKey, headerActions } = useOutletContext<ShellContext>()
  const { customers, loading } = useCustomers(ready, refreshKey)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const totalOwed = useMemo(() => customers.reduce((sum, c) => sum + Math.max(c.balance, 0), 0), [customers])
  const owingCount = useMemo(() => customers.filter((c) => c.balance > 0).length, [customers])

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    return customers.filter((c) => {
      if (query && !c.name.toLowerCase().includes(query) && !(c.phone ?? '').includes(query)) return false
      if (filter === 'owes' && c.balance <= 0) return false
      if (filter === 'overdue' && !(c.balance > 0 && isOverdue(c.last_payment_at))) return false
      return true
    })
  }, [customers, search, filter])

  if (loading) {
    return (
      <div className="flex flex-col gap-3 pt-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-rule py-3">
            <Skeleton className="size-8 rounded-full" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-16" />
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 pb-2">
      {headerActions &&
        createPortal(
          <span className="text-body text-text-secondary">
            <Amount value={totalOwed} tone={totalOwed > 0 ? 'owed' : 'default'} /> owed by {owingCount}
          </span>,
          headerActions,
        )}

      <div className="relative">
        <TextField
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or phone"
          aria-label="Search customers"
          className="pr-11"
        />
        <MagnifyingGlass size={20} aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-text-secondary" />
      </div>

      <div className="flex gap-2">
        <Chip tone="default" selected={filter === 'all'} onClick={() => setFilter('all')}>
          All
        </Chip>
        <Chip tone="owed" selected={filter === 'owes'} onClick={() => setFilter('owes')}>
          Owes money
        </Chip>
        <Chip tone="owed" selected={filter === 'overdue'} onClick={() => setFilter('overdue')}>
          Overdue 30+
        </Chip>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-(--radius-panel) border border-dashed border-rule py-12 text-center">
          <BookOpen size={32} weight="bold" className="text-text-muted" />
          <p className="text-body text-text-secondary">No customers on credit yet</p>
          <p className="text-caption text-text-muted">They'll show up here the first time you put a sale on their account.</p>
        </div>
      ) : (
        <div className="flex flex-col border-l-2 border-owed pl-2">
          {visible.map((c) => {
            const overdue = c.balance > 0 && isOverdue(c.last_payment_at)
            return (
              <Link
                key={c.id}
                to={`/khata/${c.id}`}
                className="tap-min flex items-center gap-3 border-b border-rule px-2 py-3 last:border-0 hover:bg-surface"
              >
                <Avatar name={c.name} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-body font-medium">{c.name}</span>
                  {c.phone && <span className="text-caption text-text-muted">{c.phone}</span>}
                </div>
                <Amount value={c.balance} tone={c.balance > 0 ? (overdue ? 'owed' : 'default') : 'received'} />
                <CaretRight size={16} weight="bold" className="text-text-muted" aria-hidden />
                {overdue ? (
                  <WarningCircle size={20} weight="fill" className="text-owed" aria-label="Overdue" />
                ) : (
                  <Receipt size={20} weight="duotone" className="text-received" aria-hidden />
                )}
                <CaretRight size={16} weight="bold" className="text-text-muted" />
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

