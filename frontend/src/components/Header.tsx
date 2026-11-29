import { Store } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

export function Header({ shopName }: { shopName: string }) {
  return (
    <header className="flex items-center justify-between gap-3 py-5">
      <div className="flex items-center gap-2">
        <Store className="size-5 text-brand" aria-hidden />
        <h1 className="text-lg font-semibold tracking-tight">{shopName}</h1>
      </div>
      <Badge variant="secondary" className="bg-accent text-accent-foreground">
        Demo mode
      </Badge>
    </header>
  )
}
