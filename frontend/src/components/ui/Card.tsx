import { type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/* ─────────────────────────────────────────────
 * Card
 *
 * Variants: default | outlined | elevated
 * ───────────────────────────────────────────── */

const variantStyles = {
  default: 'glass',
  outlined: 'glass',
  // No lift or 3D effect: elevation is a slightly stronger shadow only
  elevated: 'glass transition-shadow duration-200 hover:shadow-popover',
} as const;

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: keyof typeof variantStyles;
  /** Whether the card elevates on hover */
  hoverElevation?: boolean;
  children: ReactNode;
}

export function Card({
  variant = 'default',
  hoverElevation = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-card p-5 sm:p-6',
        variantStyles[variant],
        hoverElevation && 'hover:shadow-popover transition-shadow duration-200',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/* Sub-components for semantic structure */

export function CardHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('mb-4', className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('text-lg font-semibold text-ink', className)} {...props}>
      {children}
    </h3>
  );
}

export function CardContent({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn(className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('mt-5 flex items-center justify-end gap-2 border-t border-line pt-4', className)} {...props}>
      {children}
    </div>
  );
}
