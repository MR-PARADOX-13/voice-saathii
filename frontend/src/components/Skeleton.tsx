import { cn } from '@/lib/utils'

/**
 * A single shimmering block. Compose these into row layouts that mirror the
 * real content (see LedgerRow's loading variant) rather than generic cards —
 * skeletons should look like the ruled rows they stand in for.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-skeleton-shimmer rounded-(--radius-control) bg-rule/60 motion-reduce:animate-none',
        className,
      )}
      aria-hidden
    />
  )
}
