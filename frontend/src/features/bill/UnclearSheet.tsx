import { Chip } from '@/components/Chip'
import { ItemIcon } from '@/components/ItemIcon'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/Sheet'
import { guessCategory } from '@/services/categorize'
import type { Product } from '@/types'

export function UnclearSheet({
  rawText,
  guess,
  candidates,
  onPick,
  onOpenChange,
}: {
  rawText: string
  guess: string | null
  candidates: Product[]
  onPick: (product: Product) => void
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Sheet open onOpenChange={onOpenChange}>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>Which item?</SheetTitle>
        </SheetHeader>
        <p className="text-body text-text-secondary">
          Didn't catch "{guess ?? rawText}" in "{rawText}". Pick one, or close and try again.
        </p>
        {candidates.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {candidates.map((product) => (
              <Chip key={product.id} tone="default" onClick={() => onPick(product)} className="h-auto py-2">
                <ItemIcon category={guessCategory(product.name)} size={20} />
                <span className="capitalize">{product.name}</span>
              </Chip>
            ))}
          </div>
        ) : (
          <p className="text-caption text-text-muted">No close matches in the catalogue.</p>
        )}
      </SheetContent>
    </Sheet>
  )
}
