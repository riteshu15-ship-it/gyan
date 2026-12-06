import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'role'> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** Visible label shown beside the switch; also its accessible name */
  label: string;
  description?: string;
}

/** On/off setting. The whole row is the 44px touch target and it is a real keyboard-operable switch. */
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { checked, onCheckedChange, label, description, disabled, className, id, ...props },
  ref
) {
  const labelId = `${id ?? label.replace(/\s+/g, '-').toLowerCase()}-label`;
  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      id={id}
      aria-checked={checked}
      aria-labelledby={labelId}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'flex min-h-[44px] w-full items-center justify-between gap-4 rounded-input text-left outline-none',
        'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        'disabled:cursor-not-allowed disabled:opacity-60',
        className
      )}
      {...props}
    >
      <span className="min-w-0">
        <span id={labelId} className="block text-sm font-semibold text-ink">
          {label}
        </span>
        {description && <span className="mt-0.5 block text-xs text-ink-muted">{description}</span>}
      </span>
      <span
        aria-hidden
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors',
          checked ? 'border-primary bg-primary' : 'border-line-strong bg-surface-muted'
        )}
      >
        <span
          className={cn(
            'inline-block h-4 w-4 rounded-full transition-transform motion-reduce:transition-none',
            checked ? 'translate-x-6 bg-primary-on' : 'translate-x-1 bg-ink-muted'
          )}
        />
      </span>
    </button>
  );
});
