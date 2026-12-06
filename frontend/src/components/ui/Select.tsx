import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ─────────────────────────────────────────────
 * Select
 *
 * Native <select> styled consistently with <Input>.
 * ───────────────────────────────────────────── */

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: ReactNode;
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, helperText, leftIcon, placeholder, className, id, children, required, ...props }, ref) => {
    const autoId = useId();
    const selectId = id ?? (label ? label.replace(/\s+/g, '-').toLowerCase() : autoId);
    const errorId = error ? `${selectId}-error` : undefined;
    const helperId = helperText ? `${selectId}-helper` : undefined;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-sm font-semibold text-ink"
          >
            {label}
            {required && (
              <span className="ml-0.5 text-danger-text" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-muted">
              {leftIcon}
            </span>
          )}

          <select
            ref={ref}
            id={selectId}
            required={required}
            aria-invalid={!!error}
            aria-describedby={[errorId, helperId].filter(Boolean).join(' ') || undefined}
            className={cn(
              'flex h-11 w-full appearance-none rounded-input border bg-surface px-3.5 pr-10 text-sm text-ink',
              'transition duration-150',
              'outline-none focus:ring-4',
              error
                ? 'border-danger focus:border-danger focus:ring-danger/30'
                : 'border-line-strong hover:border-ink-muted focus:border-primary focus:ring-primary/30',
              leftIcon && 'pl-10',
              'disabled:cursor-not-allowed disabled:opacity-50',
              className,
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {children}
          </select>

          {/* Chevron indicator */}
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-ink-muted">
            <ChevronDown className="h-4 w-4" />
          </span>
        </div>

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

Select.displayName = 'Select';
