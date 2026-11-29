import { type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ─────────────────────────────────────────────
 * Modal
 *
 * Layout (the reason long forms no longer get cut off):
 *   ┌ header  (title, description, close)  — fixed
 *   ├ body    (children)                   — scrolls
 *   └ footer  (actions, optional)          — fixed
 * The panel is never taller than the visible screen (dvh handles mobile
 * browser bars) and becomes a bottom sheet on phones.
 * ───────────────────────────────────────────── */

const SIZES = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
} as const;

export interface ModalProps {
  open?: boolean;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onClose?: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Pinned action bar under the scrolling body (e.g. Cancel / Save) */
  footer?: ReactNode;
  size?: keyof typeof SIZES;
  className?: string;
  /** Class names for the scrolling body (padding etc.) */
  bodyClassName?: string;
}

export function Modal({
  open,
  isOpen,
  onOpenChange,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  className,
  bodyClassName,
}: ModalProps) {
  const isModalOpen = open ?? isOpen ?? false;

  const handleOpenChange = (next: boolean) => {
    onOpenChange?.(next);
    if (!next) onClose?.();
  };

  return (
    <Dialog.Root open={isModalOpen} onOpenChange={handleOpenChange}>
      <AnimatePresence>
        {isModalOpen && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              />
            </Dialog.Overlay>

            {/* The wrapper only positions the panel; clicks outside the panel reach the overlay. */}
            <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
              <Dialog.Content asChild>
                <motion.div
                  className={cn(
                    'pointer-events-auto relative flex w-full flex-col overflow-hidden',
                    'max-h-[92dvh] rounded-t-3xl sm:max-h-[min(90dvh,880px)] sm:rounded-2xl',
                    'glass-nav !bg-white dark:!bg-[#0f1a38]',
                    'focus:outline-none',
                    SIZES[size],
                    className,
                  )}
                  initial={{ opacity: 0, y: 24, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 24, scale: 0.98 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                >
                  {/* Header */}
                  <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6 dark:border-white/10">
                    <div className="min-w-0">
                      <Dialog.Title className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {title}
                      </Dialog.Title>
                      {description ? (
                        <Dialog.Description className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                          {description}
                        </Dialog.Description>
                      ) : (
                        <Dialog.Description className="sr-only">{title}</Dialog.Description>
                      )}
                    </div>
                    <Dialog.Close
                      className={cn(
                        'grid h-9 w-9 shrink-0 place-items-center rounded-lg',
                        'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
                        'dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white',
                        'outline-none transition-colors focus-visible:ring-2 focus-visible:ring-electric-500/50',
                      )}
                      aria-label="Close"
                    >
                      <X className="h-5 w-5" />
                    </Dialog.Close>
                  </div>

                  {/* Body – the only part that scrolls */}
                  <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6', bodyClassName)}>
                    {children}
                  </div>

                  {/* Footer */}
                  {footer && (
                    <div className="shrink-0 border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6 dark:border-white/10 dark:bg-white/[0.03]">
                      {footer}
                    </div>
                  )}
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
