import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const LEGAL_UPDATED = '2 December 2026';

/**
 * Optional contact address shown on the legal pages (set VITE_PRIVACY_CONTACT_EMAIL at build time).
 * Without it the pages tell people to ask their teacher or school, who can pass requests on.
 */
export const PRIVACY_CONTACT_EMAIL: string | undefined = import.meta.env.VITE_PRIVACY_CONTACT_EMAIL || undefined;

export function LegalLayout({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="app-bg">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link to="/auth" className="flex items-center gap-2.5 rounded-input outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className="grid h-9 w-9 place-items-center rounded-input bg-primary text-base font-bold text-primary-on">G</span>
            <span className="text-lg font-bold text-ink">GYAN-26</span>
          </Link>
          <Link
            to="/auth"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-input px-3 text-sm font-medium text-primary outline-none hover:bg-primary-soft focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <article className="rounded-card border border-line bg-surface p-6 shadow-card sm:p-10">
          <h1 className="text-3xl font-bold text-ink">{title}</h1>
          <p className="mt-2 text-sm text-ink-muted">Last updated {LEGAL_UPDATED}</p>
          <p className="mt-4 text-base text-ink-body">{intro}</p>
          <div className="mt-6 space-y-8">{children}</div>
        </article>
        <nav aria-label="Legal" className="mt-6 flex justify-center gap-6 text-sm">
          <Link to="/privacy" className="font-medium text-primary underline underline-offset-2">
            Privacy Policy
          </Link>
          <Link to="/terms" className="font-medium text-primary underline underline-offset-2">
            Terms of Use
          </Link>
        </nav>
      </main>
    </div>
  );
}

export function LegalSection({ heading, children }: { heading: string; children: ReactNode }) {
  const id = `legal-${heading.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-xl font-semibold text-ink">
        {heading}
      </h2>
      <div className="space-y-3 text-sm leading-relaxed text-ink-body">{children}</div>
    </section>
  );
}

export function ContactLine() {
  return PRIVACY_CONTACT_EMAIL ? (
    <p>
      Write to{' '}
      <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`} className="font-medium text-primary underline underline-offset-2">
        {PRIVACY_CONTACT_EMAIL}
      </a>
      .
    </p>
  ) : (
    <p>Ask your teacher or school, or the GYAN-26 organisers, who can pass your request on.</p>
  );
}
