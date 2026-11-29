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
    'btn-3d bg-electric-600 text-white hover:bg-electric-700 active:bg-electric-800 focus-visible:ring-electric-500/50',
  secondary:
    'border border-slate-300 bg-white text-slate-800 shadow-sm hover:border-slate-400 hover:bg-slate-50 active:bg-slate-100 ' +
    'dark:border-white/15 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10 focus-visible:ring-electric-500/40',
  ghost:
    'bg-transparent text-slate-700 hover:bg-slate-900/5 active:bg-slate-900/10 dark:text-slate-200 dark:hover:bg-white/10 focus-visible:ring-electric-500/40',
  danger:
    'bg-rose-500 text-white shadow-sm hover:bg-rose-600 active:bg-rose-700 focus-visible:ring-rose-500/40',
} as const;

const sizeStyles = {
  sm: 'h-9 px-3.5 text-sm gap-1.5 rounded-lg',
  md: 'h-11 px-5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-base gap-2.5 rounded-xl',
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
          'outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
          'focus-visible:ring-offset-white dark:focus-visible:ring-offset-navy-900',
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
