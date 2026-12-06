// @vitest-environment node
import { describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';

vi.mock('@/config/api', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() } }));

import { ImportQuestionsModal, problemRows, summarise, type ImportReport } from '@/components/questions/ImportQuestionsModal';

const report: ImportReport = {
  dryRun: true, imported: 0, total: 4, valid: 2, invalid: 1, duplicates: 1,
  rows: [
    { row: 2, status: 'ok', errors: [], text: 'A' },
    { row: 3, status: 'error', errors: ['Unknown subject code "X".'], text: 'B' },
    { row: 4, status: 'duplicate', errors: ['Already in the question bank.'], text: 'C' },
    { row: 5, status: 'ok', errors: [], text: 'D' },
  ],
};

describe('import dialog helpers', () => {
  it('summarises ready, problem and duplicate counts', () => {
    expect(summarise(report)).toBe('2 ready to import, 1 with problems, 1 already in the bank');
    expect(summarise({ ...report, invalid: 0, duplicates: 0 })).toBe('2 ready to import');
  });

  it('lists only rows that need attention, with their row numbers', () => {
    expect(problemRows(report).map((r) => r.row)).toEqual([3, 4]);
  });
});

describe('ImportQuestionsModal', () => {
  it('renders nothing while closed', () => {
    const html = renderToString(<ImportQuestionsModal open={false} onClose={() => undefined} onImported={() => undefined} />);
    expect(html).not.toContain('Import questions');
  });
});
