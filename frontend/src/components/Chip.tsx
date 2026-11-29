import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const chipVariants = cva(
  'tap-min inline-flex items-center gap-1.5 rounded-(--radius-control) border px-3 py-1 text-label transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link',
  {
    variants: {
      tone: {
        default: 'border-rule bg-surface text-text hover:bg-bg',
        action: 'border-action bg-surface text-text',
        owed: 'border-owed bg-owed-soft text-owed',
        received: 'border-received bg-received-soft text-received',
        warning: 'border-warning bg-warning-soft text-warning',
      },
      selected: {
        true: '',
        false: '',
      },
    },
    compoundVariants: [
      { tone: 'default', selected: true, class: 'border-action bg-action text-action-foreground' },
    ],
    defaultVariants: { tone: 'default', selected: false },
  },
)

export interface ChipProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof chipVariants> {}

export const Chip = React.forwardRef<HTMLButtonElement, ChipProps>(
  ({ className, tone, selected, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-pressed={selected ?? undefined}
      className={cn(chipVariants({ tone, selected }), className)}
      {...props}
    />
  ),
)
Chip.displayName = 'Chip'
