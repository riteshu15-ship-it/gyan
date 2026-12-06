import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ─────────────────────────────────────────────
 * Button
 *
 * Variants : primary | secondary | ghost | danger
 * Sizes    : sm | md | lg   (md and lg keep a 44px+ touch target)
 * Extras   : loading spinner, icons, full-width
 * ───────────────────────────────────────────── */

const variantStyles = {
  primary:
    'bg-primary text-primary-on hover:bg-primary-hover active:bg-primary-pressed',
  secondary:
    'border border-line-strong bg-surface text-ink hover:bg-surface-muted active:bg-surface-muted',
  ghost:
    'bg-transparent text-ink-body hover:bg-surface-muted active:bg-surface-muted',
  danger:
    'bg-danger text-danger-on hover:opacity-90 active:opacity-80',
} as const;

// md and lg keep a 44px+ touch target; sm is 36px and meant for dense desktop tables
const sizeStyles = {
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-input',
  md: 'h-11 px-5 text-sm gap-2 rounded-input',
  lg: 'h-12 px-6 text-base gap-2.5 rounded-input',
} as const;

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variantStyles;
  size?: keyof typeof sizeStyles;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      disabled,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          'inline-flex items-center justify-center font-semibold',
          'transition-colors duration-150 ease-out',
          'outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page',
          'disabled:pointer-events-none disabled:opacity-50',
          'select-none whitespace-nowrap',
          variantStyles[variant],
          sizeStyles[size],
          fullWidth && 'w-full',
          className,
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon && (
            <span className="shrink-0" aria-hidden="true">
              {leftIcon}
            </span>
          )
        )}

        {children}

        {!loading && rightIcon && (
          <span className="shrink-0" aria-hidden="true">
            {rightIcon}
          </span>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';
