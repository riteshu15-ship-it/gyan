// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthContext, type AuthContextValue } from '@/contexts/AuthContext';
import type { User } from '@/types';

vi.mock('@/config/api', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() } }));

import { PrivacyPolicyPage } from '@/pages/legal/PrivacyPolicyPage';
import { TermsPage } from '@/pages/legal/TermsPage';
import { PrivacyCard } from '@/components/profile/PrivacyCard';
import { Switch } from '@/components/ui/Switch';

const text = (html: string) => html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function renderWithUser(ui: React.ReactElement, user: Partial<User>): string {
  const value = { user: { _id: 'u1', name: 'Asha Verma', email: 'a@x.com', role: 'player', ...user }, isLoading: false, refreshUser: vi.fn(), logout: vi.fn() } as unknown as AuthContextValue;
  return renderToString(
    <QueryClientProvider client={new QueryClient()}>
      <AuthContext.Provider value={value}>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}

describe('legal pages', () => {
  it('privacy policy explains minors, leaderboard names, hiding and deletion', () => {
    const t = text(renderToString(<MemoryRouter><PrivacyPolicyPage /></MemoryRouter>));
    expect(t).toContain('Privacy Policy');
    expect(t).toContain('first name and the first letter of your last name');
    expect(t).toContain('Hide me from public leaderboards');
    expect(t).toContain('Delete your account and data');
    expect(t).toContain('under 18');
  });

  it('terms cover fair play and exam-mode auto-submit', () => {
    const t = text(renderToString(<MemoryRouter><TermsPage /></MemoryRouter>));
    expect(t).toContain('Terms of Use');
    expect(t).toContain('submitted automatically');
  });
});

describe('Switch', () => {
  it('is an accessible switch that reflects its state', () => {
    const html = renderToString(<Switch label="Hide me" checked onCheckedChange={() => undefined} />);
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('aria-labelledby');
    expect(html).toContain('min-h-[44px]');
  });
});

describe('PrivacyCard', () => {
  it('offers the leaderboard switch and account deletion to players', () => {
    const html = renderWithUser(<PrivacyCard />, { hideFromLeaderboards: true });
    expect(html).toContain('aria-checked="true"');
    expect(text(html)).toContain('Delete my account');
  });

  it('does not offer self-deletion to admins', () => {
    const html = renderWithUser(<PrivacyCard />, { role: 'superAdmin' });
    expect(text(html)).not.toContain('Delete my account');
    expect(html).toContain('aria-checked="false"');
  });
});
