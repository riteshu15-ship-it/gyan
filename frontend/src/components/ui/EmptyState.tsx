import { type ReactNode } from 'react';
import { type LucideIcon, HelpCircle } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
  children?: ReactNode;
}

export function EmptyState({
  icon: Icon = HelpCircle,
  title,
  description,
  actionLabel,
  onAction,
  className,
  children,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center p-8 rounded-card border border-dashed border-line-strong bg-surface',
        className
      )}
    >
      <div className="w-14 h-14 rounded-card bg-primary-soft flex items-center justify-center text-primary mb-4">
        <Icon className="w-7 h-7" />
      </div>

      <h3 className="text-lg font-semibold text-ink">
        {title}
      </h3>

      {description && (
        <p className="mt-1 text-sm text-ink-muted max-w-sm">
          {description}
        </p>
      )}

      {actionLabel && onAction && (
        <div className="mt-5">
          <Button onClick={onAction} size="sm">
            {actionLabel}
          </Button>
        </div>
      )}

      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
