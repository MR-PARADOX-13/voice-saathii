import { cn } from '@/lib/utils'

export function Stamp({ kind }: { kind: 'paid' | 'credit' }) {
  return (
    <div
      className={cn(
        '-rotate-[8deg] pointer-events-none inline-flex animate-stamp items-center rounded-(--radius-control) border-4 px-4 py-1.5 text-title font-bold tracking-wide uppercase motion-reduce:animate-stamp-fade',
        kind === 'paid' ? 'border-received text-received' : 'border-owed text-owed',
      )}
    >
      {kind === 'paid' ? 'Paid' : 'On credit'}
    </div>
  )
}
