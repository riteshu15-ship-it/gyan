// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/config/api', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() } }));

import { MyResultsPage } from '@/pages/MyResultsPage';
import type { SoloHistoryItem, UserMatchHistoryItem } from '@/types';

const text = (html: string) => html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const solo = (over: Partial<SoloHistoryItem>): SoloHistoryItem => ({
  _id: 'a1', quizId: 'q1', mode: 'quiz', title: 'Fractions Quiz', status: 'finished', totalScore: 8, maxScore: 10,
  accuracy: 0.8, passed: true, progress: { answered: 10, total: 10 }, createdAt: '2026-12-01T10:00:00Z', ...over,
});

const competition = {
  _id: 'r1', gameSessionId: 's1',
  competition: { _id: 'c1', name: 'Inter-School Quiz Night', category: 'Class 8', status: 'Completed', startAt: '2026-11-20T10:00:00Z', endAt: '2026-11-20T11:00:00Z' },
  team: { _id: 't1', name: 'Aarav S. (Solo)', category: 'Class 8' },
  rank: 3, playerScore: 420, accuracy: 0.9, isProvisional: false, playedAt: '2026-11-20T10:30:00Z',
} as unknown as UserMatchHistoryItem;

function render(url: string, seed: (qc: QueryClient) => void): string {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  seed(qc);
  return text(
    renderToString(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[url]}>
          <MyResultsPage />
        </MemoryRouter>
      </QueryClientProvider>
    )
  );
}

describe('My results', () => {
  it('has the three tabs', () => {
    const t = render('/my-results', () => undefined);
    expect(t).toContain('Competitions');
    expect(t).toContain('Quizzes');
    expect(t).toContain('Practice');
  });

  it('opens on Competitions and lists scorecards', () => {
    const t = render('/my-results', (qc) =>
      qc.setQueryData(['my-results', 'competitions', 1], { items: [competition], totalPages: 1 })
    );
    expect(t).toContain('Inter-School Quiz Night');
    expect(t).toContain('420 pts');
  });

  it('honours ?tab=quizzes and shows only quiz attempts there', () => {
    const t = render('/my-results?tab=quizzes', (qc) =>
      qc.setQueryData(['solo-history', 'my-results'], [solo({}), solo({ _id: 'a2', mode: 'practice', title: 'Algebra Practice' })])
    );
    expect(t).toContain('Fractions Quiz');
    expect(t).not.toContain('Algebra Practice');
  });

  it('honours ?tab=practice', () => {
    const t = render('/my-results?tab=practice', (qc) =>
      qc.setQueryData(['solo-history', 'my-results'], [solo({}), solo({ _id: 'a2', mode: 'practice', title: 'Algebra Practice' })])
    );
    expect(t).toContain('Algebra Practice');
    expect(t).not.toContain('Fractions Quiz');
  });

  it('falls back to Competitions for an unknown tab', () => {
    const t = render('/my-results?tab=nonsense', (qc) =>
      qc.setQueryData(['my-results', 'competitions', 1], { items: [competition], totalPages: 1 })
    );
    expect(t).toContain('Inter-School Quiz Night');
  });

  it('shows an in-progress attempt with a resume badge', () => {
    const t = render('/my-results?tab=quizzes', (qc) =>
      qc.setQueryData(['solo-history', 'my-results'], [solo({ status: 'in_progress', progress: { answered: 3, total: 10 } })])
    );
    expect(t).toContain('Resume');
  });

  it('shows a friendly empty state', () => {
    const t = render('/my-results?tab=practice', (qc) => qc.setQueryData(['solo-history', 'my-results'], []));
    expect(t).toContain('No practice rounds yet');
  });
});
