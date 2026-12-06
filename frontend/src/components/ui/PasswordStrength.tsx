import { useMemo } from 'react';
import { cn } from '@/lib/utils';

interface PasswordStrengthProps {
  password: string;
  className?: string;
}

export function PasswordStrength({ password, className }: PasswordStrengthProps) {
  const { score, label, colorClass } = useMemo(() => {
    if (!password) {
      return { score: 0, label: '', colorClass: 'bg-line' };
    }

    let points = 0;
    if (password.length >= 8) points++;
    if (password.length >= 12) points++;
    if (/[A-Z]/.test(password)) points++;
    if (/[a-z]/.test(password)) points++;
    if (/[0-9]/.test(password)) points++;
    if (/[^A-Za-z0-9]/.test(password)) points++;

    if (points <= 2) {
      return {
        score: 1,
        label: 'Weak',
        colorClass: 'bg-danger',
      };
    }
    if (points <= 4) {
      return {
        score: 2,
        label: 'Fair',
        colorClass: 'bg-accent',
      };
    }
    if (points <= 5) {
      return {
        score: 3,
        label: 'Good',
        colorClass: 'bg-info',
      };
    }
    return {
      score: 4,
      label: 'Strong',
      colorClass: 'bg-success',
    };
  }, [password]);

  if (!password) return null;

  return (
    <div className={cn('space-y-1.5 mt-1.5', className)}>
      <div className="flex gap-1.5 h-1.5">
        {[1, 2, 3, 4].map((step) => (
          <div
            key={step}
            className={cn(
              'h-full flex-1 rounded-full transition-all duration-300',
              step <= score
                ? colorClass
                : 'bg-line'
            )}
          />
        ))}
      </div>
      <div className="flex justify-between items-center text-xs">
        <span className="text-ink-muted">Password strength</span>
        <span
          className={cn(
            'font-medium',
            score === 1 && 'text-danger-text',
            score === 2 && 'text-accent-text',
            score === 3 && 'text-info',
            score === 4 && 'text-success'
          )}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
