import * as React from 'react'
import { cn } from '@/lib/utils'

const fieldClass =
  'w-full rounded-(--radius-control) border border-rule bg-surface px-3 py-2 text-body text-text placeholder:text-text-muted transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:cursor-not-allowed disabled:opacity-50'

export interface TextFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export const TextField = React.forwardRef<HTMLInputElement, TextFieldProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const generatedId = React.useId()
    const fieldId = id ?? generatedId
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={fieldId} className="text-label text-text-secondary">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={fieldId}
          className={cn(fieldClass, 'h-11', error && 'border-owed', className)}
          aria-invalid={!!error}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          {...props}
        />
        {error && (
          <p id={`${fieldId}-error`} className="text-caption text-owed">
            {error}
          </p>
        )}
      </div>
    )
  },
)
TextField.displayName = 'TextField'

export interface TextAreaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
}

export const TextAreaField = React.forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
  ({ className, label, id, ...props }, ref) => {
    const generatedId = React.useId()
    const fieldId = id ?? generatedId
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={fieldId} className="text-label text-text-secondary">
            {label}
          </label>
        )}
        <textarea ref={ref} id={fieldId} className={cn(fieldClass, 'min-h-20 resize-none', className)} {...props} />
      </div>
    )
  },
)
TextAreaField.displayName = 'TextAreaField'
