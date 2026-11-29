import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'tap-min inline-flex items-center justify-center gap-2 rounded-(--radius-control) border text-label font-medium transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'border-transparent bg-action text-action-foreground hover:bg-action-hover active:bg-action-hover',
        secondary: 'border-rule bg-surface text-text hover:bg-bg',
        ghost: 'border-transparent bg-transparent text-text hover:bg-surface',
        danger: 'border-transparent bg-owed text-surface hover:brightness-110',
      },
      size: {
        default: 'h-11 px-4',
        primary: 'h-(--size-tap-primary) px-6 text-body',
        sm: 'h-9 px-3 text-caption',
      },
    },
    defaultVariants: {
      variant: 'secondary',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', asChild = false, ...props }, ref) => {
    if (asChild) {
      return <Slot.Root ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
    }
    return <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  },
)
Button.displayName = 'Button'
