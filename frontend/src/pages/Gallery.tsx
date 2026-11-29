import { useState } from 'react'
import { Button } from '@/components/Button'
import { IconButton } from '@/components/IconButton'
import { TextField, TextAreaField } from '@/components/TextField'
import { Chip } from '@/components/Chip'
import { Skeleton } from '@/components/Skeleton'
import { Amount } from '@/components/Amount'
import { ItemIcon, type ItemCategory } from '@/components/ItemIcon'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from '@/components/Dialog'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/Sheet'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/Tooltip'
import { useSnackbarStore } from '@/stores/snackbarStore'
import { Trash } from '@phosphor-icons/react'

const CATEGORIES: ItemCategory[] = ['grains', 'flour', 'oil', 'milk', 'biscuits', 'soap', 'spices', 'tea', 'snacks', 'other']

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-b border-rule pb-6">
      <h2 className="text-heading font-medium">{title}</h2>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  )
}

function GalleryPanel({ theme }: { theme: 'light' | 'dark' }) {
  const show = useSnackbarStore((s) => s.show)
  const [selectedChip, setSelectedChip] = useState(false)

  return (
    <div data-theme={theme} className="flex flex-1 flex-col gap-6 rounded-(--radius-panel) border border-rule bg-bg p-6 text-text">
      <h3 className="text-label font-medium text-text-muted uppercase">{theme}</h3>

      <Section title="Buttons">
        <Button variant="primary">Settle bill</Button>
        <Button variant="secondary">Cancel</Button>
        <Button variant="ghost">Skip</Button>
        <Button variant="danger">Delete</Button>
        <Button variant="primary" disabled>
          Disabled
        </Button>
        <IconButton label="Delete item" variant="secondary">
          <Trash size={18} weight="bold" />
        </IconButton>
      </Section>

      <Section title="Text fields">
        <TextField label="Customer name" placeholder="Sharma ji" className="max-w-xs" />
        <TextAreaField label="Note" placeholder="Type a command…" className="max-w-xs" />
      </Section>

      <Section title="Chips">
        <Chip tone="default" selected={selectedChip} onClick={() => setSelectedChip((v) => !v)}>
          Owes money
        </Chip>
        <Chip tone="owed">Overdue 30+</Chip>
        <Chip tone="received">Paid today</Chip>
        <Chip tone="warning">Low stock</Chip>
      </Section>

      <Section title="Amounts">
        <Amount value={1240} />
        <Amount value={1240} tone="owed" signed />
        <Amount value={500} tone="received" signed />
      </Section>

      <Section title="Item icons">
        {CATEGORIES.map((c) => (
          <div key={c} className="flex flex-col items-center gap-1">
            <ItemIcon category={c} />
            <span className="text-caption text-text-muted">{c}</span>
          </div>
        ))}
      </Section>

      <Section title="Skeleton">
        <div className="flex w-full max-w-xs flex-col gap-2">
          <div className="flex items-center gap-3">
            <Skeleton className="size-8" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-12" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="size-8" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-12" />
          </div>
        </div>
      </Section>

      <Section title="Tooltip">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="secondary">Hover me</Button>
            </TooltipTrigger>
            <TooltipContent>This is a tooltip</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </Section>

      <Section title="Dialog">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="danger">Delete customer</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Sharma ji?</DialogTitle>
            </DialogHeader>
            <p className="text-body text-text-secondary">This removes their ledger. This can't be undone.</p>
            <DialogFooter>
              <Button variant="secondary">Cancel</Button>
              <Button variant="danger">Delete</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Section>

      <Section title="Sheet">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="secondary">Open sheet</Button>
          </SheetTrigger>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle>Record a payment</SheetTitle>
            </SheetHeader>
            <p className="text-body text-text-secondary">Sheet content goes here.</p>
          </SheetContent>
        </Sheet>
      </Section>

      <Section title="Snackbar">
        <Button variant="secondary" onClick={() => show('Sale saved.', () => show('Sale undone.'))}>
          Trigger snackbar
        </Button>
      </Section>
    </div>
  )
}

export function Gallery() {
  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-4 p-6">
      <h1 className="text-title font-medium">Component gallery</h1>
      <div className="flex flex-col gap-6 lg:flex-row">
        <GalleryPanel theme="light" />
        <GalleryPanel theme="dark" />
      </div>
    </div>
  )
}
