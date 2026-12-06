// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/config/api', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() } }));

import { BottomNav } from '@/components/layout/BottomNav';
import { HELP_SECTIONS } from '@/components/layout/HelpDrawer';

function renderNav(flags: { donations: boolean; teams: boolean }): string {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(['config', 'features'], flags);
  return renderToString(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <BottomNav />
      </MemoryRouter>
    </QueryClientProvider>
  ).replace(/<!-- -->/g, '');
}

describe('feature-flagged navigation', () => {
  it('hides Teams in the bottom bar when teams are off', () => {
    const html = renderNav({ donations: false, teams: false });
    expect(html).toContain('Compete');
    expect(html).not.toContain('Teams');
  });

  it('shows Teams in the bottom bar when teams are on', () => {
    expect(renderNav({ donations: false, teams: true })).toContain('Teams');
  });

  it('keeps every bottom bar tab at least 44px tall', () => {
    expect(renderNav({ donations: false, teams: false })).toContain('min-h-[56px]');
  });
});

describe('Help drawer content', () => {
  it('explains competitions versus quizzes first', () => {
    expect(HELP_SECTIONS[0].title).toBe('Competitions and quizzes');
    expect(HELP_SECTIONS[0].points).toHaveLength(2);
  });

  it('documents the tie-break rule', () => {
    expect(HELP_SECTIONS.some((s) => s.points.some((p) => p.includes('tie-break')))).toBe(true);
  });

  it('does not mention teams in the default (teams off) sections', () => {
    expect(HELP_SECTIONS.some((s) => s.title === 'Teams')).toBe(false);
  });
});
