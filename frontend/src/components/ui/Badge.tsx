import { type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

/* ─────────────────────────────────────────────
 * Badge
 *
 * Variants : default | success | warning | error | info
 * Sizes    : sm | md
 * ───────────────────────────────────────────── */

const variantStyles = {
  default: 'bg-surface-muted text-ink-body',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  error: 'bg-danger-soft text-danger-text',
  info: 'bg-info-soft text-info',
} as const;

const sizeStyles = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-xs',
} as const;

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: keyof typeof variantStyles;
  size?: keyof typeof sizeStyles;
}

export function Badge({
  variant = 'default',
  size = 'md',
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full font-semibold leading-none whitespace-nowrap',
        variantStyles[variant],
        sizeStyles[size],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
