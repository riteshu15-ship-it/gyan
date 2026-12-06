import { describe, it, expect, vi, beforeEach } from 'vitest';

const mocks = vi.hoisted(() => ({
  competitionFindById: vi.fn(),
  resultFind: vi.fn(),
  resultCount: vi.fn(),
  memberFind: vi.fn(),
}));

vi.mock('../src/models/Competition.js', () => ({ Competition: { findById: mocks.competitionFindById } }));
vi.mock('../src/models/Result.js', () => ({ Result: { find: mocks.resultFind, countDocuments: mocks.resultCount } }));
vi.mock('../src/models/TeamMember.js', () => ({ TeamMember: { find: mocks.memberFind } }));
vi.mock('../src/models/PlayerResult.js', () => ({ PlayerResult: {} }));
vi.mock('../src/models/GameSession.js', () => ({ GameSession: {} }));
vi.mock('../src/models/PlayerAnswer.js', () => ({ PlayerAnswer: {} }));
vi.mock('../src/models/Question.js', () => ({ Question: {} }));

import { getLeaderboard } from '../src/services/result.service.js';

function chain<T>(value: T) {
  const c: Record<string, unknown> = {};
  for (const m of ['sort', 'skip', 'limit', 'populate']) c[m] = () => c;
  c.lean = () => Promise.resolve(value);
  return c;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.competitionFindById.mockResolvedValue({ _id: 'c1', name: 'Quiz Night', category: 'Class 8', status: 'Completed', tieBreakRules: [] });
  mocks.resultCount.mockResolvedValue(3);
  mocks.resultFind.mockReturnValue(
    chain([
      { _id: 'r1', rank: 1, teamId: { _id: 't1', name: 'Aarav Sharma (Solo)' } },
      { _id: 'r2', rank: 2, teamId: { _id: 't2', name: 'Meera Rao (Solo)' } },
      { _id: 'r3', rank: 3, teamId: { _id: 't3', name: 'The Brainiacs' } },
    ])
  );
  mocks.memberFind.mockImplementation(({ teamId }: { teamId: string }) => {
    const rows: Record<string, unknown[]> = {
      t1: [{ role: 'leader', userId: { _id: 'u1', name: 'Aarav Sharma', avatar: 'a.png' } }],
      t2: [{ role: 'leader', userId: { _id: 'u2', name: 'Meera Rao', avatar: 'm.png', hideFromLeaderboards: true } }],
      t3: [
        { role: 'leader', userId: { _id: 'u3', name: 'Kabir Singh Chauhan' } },
        { role: 'member', userId: { _id: 'u4', name: 'Isha Verma' } },
      ],
    };
    return chain(rows[teamId]);
  });
});

describe('public leaderboard privacy', () => {
  it('shows first name plus last initial and never a surname', async () => {
    const { leaderboard } = await getLeaderboard('c1');
    const json = JSON.stringify(leaderboard);
    for (const surname of ['Sharma', 'Rao', 'Chauhan', 'Singh', 'Verma']) {
      expect(json).not.toContain(surname);
    }
    expect(leaderboard[0].members[0].name).toBe('Aarav S.');
    expect(leaderboard[2].members.map((m: { name: string }) => m.name)).toEqual(['Kabir C.', 'Isha V.']);
  });

  it('renames solo entries so the full name is not in the team name', async () => {
    const { leaderboard } = await getLeaderboard('c1');
    expect(leaderboard[0].teamId.name).toBe('Aarav S. (Solo)');
    expect(leaderboard[2].teamId.name).toBe('The Brainiacs'); // a chosen team name is left alone
  });

  it('makes opted-out players anonymous and hides their avatar, keeping their rank', async () => {
    const { leaderboard } = await getLeaderboard('c1');
    expect(leaderboard[1].rank).toBe(2);
    expect(leaderboard[1].members[0].name).toBe('Anonymous player');
    expect(leaderboard[1].members[0].avatar).toBeUndefined();
    expect(leaderboard[1].teamId.name).toBe('Anonymous player (Solo)');
  });
});
