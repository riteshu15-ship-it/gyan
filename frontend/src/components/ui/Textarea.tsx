import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

/* Multi-line input that matches <Input/> (label, error, helper text, RHF compatible). */

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, helperText, className, id, required, rows = 3, ...props }, ref) => {
    const autoId = useId();
    const fieldId = id ?? (label ? label.replace(/\s+/g, '-').toLowerCase() : autoId);
    const errorId = error ? `${fieldId}-error` : undefined;
    const helperId = helperText ? `${fieldId}-helper` : undefined;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={fieldId} className="block text-sm font-semibold text-ink">
            {label}
            {required && (
              <span className="ml-0.5 text-danger-text" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}
        <textarea
          ref={ref}
          id={fieldId}
          rows={rows}
          required={required}
          aria-invalid={!!error}
          aria-describedby={[errorId, helperId].filter(Boolean).join(' ') || undefined}
          className={cn(
            'block w-full resize-y rounded-input border bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink',
            'placeholder:text-ink-muted',
            'outline-none transition duration-150 focus:ring-2',
            error
              ? 'border-danger focus:border-danger focus:ring-danger/30'
              : 'border-line-strong hover:border-ink-muted focus:border-primary focus:ring-primary/30',
            'disabled:cursor-not-allowed disabled:opacity-60',
            className,
          )}
          {...props}
        />
        {error && (
          <p id={errorId} role="alert" className="text-xs font-medium text-danger-text">
            {error}
          </p>
        )}
        {!error && helperText && (
          <p id={helperId} className="text-xs text-ink-muted">
            {helperText}
          </p>
        )}
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';
