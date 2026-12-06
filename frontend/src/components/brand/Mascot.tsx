import { cn } from '@/lib/utils';

interface MascotProps {
  className?: string;
  /** Accessible description; decorative when omitted */
  title?: string;
}

/**
 * "Gyani" — the friendly GYAN-26 owl mascot (inline SVG, no external assets).
 * Decorative by default (aria-hidden) unless a title is given.
 */
export function Mascot({ className, title }: MascotProps) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={cn('drop-shadow-xl', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id="gy-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'rgb(var(--c-primary) / 0.65)' }} />
          <stop offset="1" style={{ stopColor: 'rgb(var(--c-primary))' }} />
        </linearGradient>
        <linearGradient id="gy-belly" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'rgb(var(--c-hero-on))' }} />
          <stop offset="1" style={{ stopColor: 'rgb(var(--c-primary-soft))' }} />
        </linearGradient>
      </defs>
      {/* body */}
      <ellipse cx="100" cy="122" rx="62" ry="64" fill="url(#gy-body)" />
      <ellipse cx="100" cy="140" rx="38" ry="40" fill="url(#gy-belly)" />
      {/* wings */}
      <path d="M40 120c-14 10-16 34-6 48 12-4 22-18 22-34z" style={{ fill: 'rgb(var(--c-primary))' }} />
      <path d="M160 120c14 10 16 34 6 48-12-4-22-18-22-34z" style={{ fill: 'rgb(var(--c-primary))' }} />
      {/* eyes */}
      <circle cx="76" cy="96" r="22" style={{ fill: 'rgb(var(--c-hero-on))' }} />
      <circle cx="124" cy="96" r="22" style={{ fill: 'rgb(var(--c-hero-on))' }} />
      <circle cx="80" cy="98" r="10" style={{ fill: 'rgb(var(--c-hero))' }} />
      <circle cx="120" cy="98" r="10" style={{ fill: 'rgb(var(--c-hero))' }} />
      <circle cx="83" cy="94" r="3.5" style={{ fill: 'rgb(var(--c-hero-on))' }} />
      <circle cx="123" cy="94" r="3.5" style={{ fill: 'rgb(var(--c-hero-on))' }} />
      {/* beak */}
      <path d="M92 108h16l-8 14z" style={{ fill: 'rgb(var(--c-accent))' }} />
      {/* feet */}
      <ellipse cx="82" cy="184" rx="14" ry="6" style={{ fill: 'rgb(var(--c-accent))' }} />
      <ellipse cx="118" cy="184" rx="14" ry="6" style={{ fill: 'rgb(var(--c-accent))' }} />
      {/* graduation cap */}
      <path d="M100 36 44 58l56 22 56-22z" style={{ fill: 'rgb(var(--c-hero))' }} />
      <path d="M72 70v16c0 8 56 8 56 0V70l-28 11z" style={{ fill: 'rgb(var(--c-hero) / 0.85)' }} />
      <path d="M150 62v26" style={{ stroke: 'rgb(var(--c-accent))' }} strokeWidth="4" strokeLinecap="round" />
      <circle cx="150" cy="92" r="5" style={{ fill: 'rgb(var(--c-accent))' }} />
    </svg>
  );
}
