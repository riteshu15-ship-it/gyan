import { type ReactNode } from 'react';
import * as RadixTabs from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

/* ─────────────────────────────────────────────
 * Tabs
 *
 * Built on Radix Tabs. Styled triggers with an
 * animated underline indicator.
 * ───────────────────────────────────────────── */

// ── Root ──────────────────────────────────────

export interface TabsProps {
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
  className?: string;
}

export function Tabs({ className, children, ...props }: TabsProps) {
  return (
    <RadixTabs.Root className={cn('w-full', className)} {...props}>
      {children}
    </RadixTabs.Root>
  );
}

// ── TabsList ──────────────────────────────────

export interface TabsListProps {
  children: ReactNode;
  className?: string;
}

export function TabsList({ className, children }: TabsListProps) {
  return (
    <RadixTabs.List
      className={cn(
        'inline-flex w-full items-center gap-1 rounded-card bg-surface-muted p-1',
        className,
      )}
    >
      {children}
    </RadixTabs.List>
  );
}

// ── TabsTrigger ───────────────────────────────

export interface TabsTriggerProps {
  value: string;
  children: ReactNode;
  className?: string;
}

export function TabsTrigger({ value, className, children }: TabsTriggerProps) {
  return (
    <RadixTabs.Trigger
      value={value}
      className={cn(
        'relative flex-1 min-h-[44px] px-4 py-2 text-sm font-semibold text-center rounded-input',
        'text-ink-muted',
        'transition-all duration-200',
        'hover:text-ink',
        'outline-none focus-visible:ring-2 focus-visible:ring-primary',
        // Active tab: solid surface pill with primary text
        'data-[state=active]:bg-surface data-[state=active]:text-primary data-[state=active]:shadow-card',
        className,
      )}
    >
      {children}
    </RadixTabs.Trigger>
  );
}

// ── TabsContent ───────────────────────────────

export interface TabsContentProps {
  value: string;
  children: ReactNode;
  className?: string;
}

export function TabsContent({ value, className, children }: TabsContentProps) {
  return (
    <RadixTabs.Content
      value={value}
      className={cn('mt-4 outline-none animate-fade-in', className)}
    >
      {children}
    </RadixTabs.Content>
  );
}
