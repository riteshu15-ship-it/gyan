import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';

const mocks = vi.hoisted(() => ({
  subjectFind: vi.fn(),
  categoryFind: vi.fn(),
  questionFind: vi.fn(),
  insertMany: vi.fn(),
  logAudit: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../src/models/Subject.js', () => ({ Subject: { find: mocks.subjectFind } }));
vi.mock('../src/models/Category.js', () => ({ Category: { find: mocks.categoryFind } }));
vi.mock('../src/models/Question.js', () => ({ Question: { find: mocks.questionFind, insertMany: mocks.insertMany, countDocuments: vi.fn() } }));
vi.mock('../src/services/audit.service.js', () => ({ logAudit: mocks.logAudit }));

import { parseCsv, buildTemplateCsv, validateImportTable, importQuestionsCsv, duplicateKey, IMPORT_MAX_ROWS, type ImportContext } from '../src/services/questionImport.service.js';
import { app } from '../src/app.js';
import { generateAccessToken } from '../src/utils/jwt.js';

const SUBJECT_ID = '64f1234567890abcdef12345';
const ctx = (existing: string[] = []): ImportContext => ({
  subjects: new Map([['sci', SUBJECT_ID], ['gk', SUBJECT_ID], ['math', SUBJECT_ID]]),
  levels: new Map([['class 5', 'Class 5'], ['class 6', 'Class 6'], ['class 7', 'Class 7']]),
  existingKeys: new Set(existing),
});

const HEADER = 'text,type,option_a,option_b,option_c,option_d,correct_answers,subject_code,education_level,difficulty';
const table = (...lines: string[]) => parseCsv([HEADER, ...lines].join('\n'));
const actor = { userId: '64f1234567890abcdef99999', role: 'teacher' as const };

describe('parseCsv', () => {
  it('handles quotes, commas, line breaks inside quotes and CRLF', () => {
    const rows = parseCsv('a,b\r\n"x, y","line1\nline2"\r\n"say ""hi""",z');
    expect(rows).toEqual([['a', 'b'], ['x, y', 'line1\nline2'], ['say "hi"', 'z']]);
  });

  it('strips a BOM and ignores blank lines', () => {
    expect(parseCsv('\uFEFFa,b\n\n1,2\n')).toEqual([['a', 'b'], ['1', '2']]);
  });

  it('keeps Hindi and Marathi text intact', () => {
    expect(parseCsv('text\nभारत की राजधानी क्या है?')[1][0]).toBe('भारत की राजधानी क्या है?');
  });
});

describe('template', () => {
  it('starts with a BOM, lists every column and its own examples validate', () => {
    const csv = buildTemplateCsv();
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const report = validateImportTable(parseCsv(csv), ctx());
    expect(report.invalid).toBe(0);
    expect(report.valid).toBe(3);
  });
});

describe('validateImportTable', () => {
  it('accepts valid choice, typed and fill-in-the-blank rows', () => {
    const t = parseCsv(
      [
        'text,type,option_a,option_b,correct_answers,subject_code,education_level',
        'Pick the larger,single_choice,5,3,A,SCI,Class 5',
        'Capital of India?,text_answer,,,New Delhi|Delhi,GK,Class 5',
        'The capital is ____.,fill_blank,,,Delhi,GK,Class 6',
        'The sky is blue,true_false,,,true,SCI,Class 5',
      ].join('\n')
    );
    const r = validateImportTable(t, ctx());
    expect(r.rows.map((x) => x.status)).toEqual(['ok', 'ok', 'ok', 'ok']);
    expect(r.rows[1].question?.correctAnswers).toEqual(['New Delhi', 'Delhi']);
    expect(r.rows[3].question?.options).toHaveLength(2);
  });

  it('reports row-by-row errors with spreadsheet row numbers', () => {
    const r = validateImportTable(
      table(
        'Good question,single_choice,A1,B1,,,A,SCI,Class 5,easy',
        ',single_choice,A1,B1,,,A,SCI,Class 5,easy',
        'Unknown subject,single_choice,A1,B1,,,A,NOPE,Class 5,easy',
        'Bad level,single_choice,A1,B1,,,A,SCI,Class 99,easy',
        'Answer not an option,single_choice,A1,B1,,,D,SCI,Class 5,easy',
        'Two answers on single,single_choice,A1,B1,,,A|B,SCI,Class 5,easy',
        'Bad type,essay,A1,B1,,,A,SCI,Class 5,easy',
        'Bad difficulty,single_choice,A1,B1,,,A,SCI,Class 5,impossible',
        'One option,single_choice,A1,,,,A,SCI,Class 5,easy'
      ),
      ctx()
    );
    expect(r.valid).toBe(1);
    expect(r.invalid).toBe(8);
    expect(r.rows.map((x) => x.row)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(r.rows[1].errors.join(' ')).toContain('empty');
    expect(r.rows[2].errors.join(' ')).toContain('Unknown subject');
    expect(r.rows[3].errors.join(' ')).toContain('Unknown education level');
    expect(r.rows[4].errors.join(' ')).toContain('not one of the options');
    expect(r.rows[5].errors.join(' ')).toContain('exactly one');
    expect(r.rows[6].errors.join(' ')).toContain('Unknown type');
  });

  it('flags a fill-in-the-blank without ____ and options on typed questions', () => {
    const t = parseCsv(
      ['text,type,option_a,correct_answers,subject_code,education_level', 'No blank here,fill_blank,,Delhi,GK,Class 5', 'Typed with option,text_answer,x,Delhi,GK,Class 5'].join('\n')
    );
    const r = validateImportTable(t, ctx());
    expect(r.rows.map((x) => x.status)).toEqual(['error', 'error']);
  });

  it('marks duplicates already in the bank and repeated within the file', () => {
    const existing = duplicateKey('Class 5', SUBJECT_ID, 'single_choice', 'Already  here?');
    const r = validateImportTable(
      table('Already here?,single_choice,A1,B1,,,A,SCI,Class 5,easy', 'New one,single_choice,A1,B1,,,A,SCI,Class 5,easy', 'new   one!,single_choice,A1,B1,,,A,SCI,Class 5,easy'),
      ctx([existing])
    );
    expect(r.rows.map((x) => x.status)).toEqual(['duplicate', 'ok', 'duplicate']);
    expect(r.duplicates).toBe(2);
  });

  it('rejects missing or unknown columns with a helpful message', () => {
    expect(() => validateImportTable(parseCsv('text,type\nQ,single_choice'), ctx())).toThrow(/Missing required column/);
    expect(() => validateImportTable(parseCsv(`${HEADER},surprise\nQ,single_choice,A,B,,,A,SCI,Class 5,easy,x`), ctx())).toThrow(/Unknown column/);
  });

  it('enforces the 500-row limit', () => {
    const lines = Array.from({ length: IMPORT_MAX_ROWS + 1 }, (_, i) => `Q${i},single_choice,A,B,,,A,SCI,Class 5,easy`);
    expect(() => validateImportTable(table(...lines), ctx())).toThrow(/at most 500/);
    const ok = Array.from({ length: IMPORT_MAX_ROWS }, (_, i) => `Question number ${i},single_choice,A,B,,,A,SCI,Class 5,easy`);
    expect(validateImportTable(table(...ok), ctx()).total).toBe(IMPORT_MAX_ROWS);
  });
});

describe('importQuestionsCsv', () => {
  const csv = [HEADER, 'Q one,single_choice,A1,B1,,,A,SCI,Class 5,easy', 'Q two,single_choice,A1,B1,,,B,SCI,Class 5,easy', ',single_choice,A1,B1,,,A,SCI,Class 5,easy'].join('\n');

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.subjectFind.mockReturnValue({ select: () => ({ lean: () => Promise.resolve([{ _id: SUBJECT_ID, code: 'SCI' }]) }) });
    mocks.categoryFind.mockReturnValue({ select: () => ({ lean: () => Promise.resolve([{ name: 'Class 5' }]) }) });
    mocks.questionFind.mockReturnValue({ select: () => ({ lean: () => Promise.resolve([]) }) });
    mocks.insertMany.mockImplementation(async (docs: unknown[]) => docs);
  });

  it('dry run reports but never writes', async () => {
    const r = await importQuestionsCsv(actor, csv, true);
    expect(r).toMatchObject({ dryRun: true, imported: 0, valid: 2, invalid: 1 });
    expect(mocks.insertMany).not.toHaveBeenCalled();
    expect(mocks.logAudit).not.toHaveBeenCalled();
  });

  it('a real import saves only the valid rows, owned by the importer, and audits it', async () => {
    const r = await importQuestionsCsv(actor, csv, false);
    expect(r.imported).toBe(2);
    const docs = mocks.insertMany.mock.calls[0][0];
    expect(docs).toHaveLength(2);
    expect(docs[0]).toMatchObject({ createdBy: actor.userId, points: 100, timeLimit: 30, status: 'published' });
    expect(mocks.logAudit).toHaveBeenCalledWith(expect.objectContaining({ action: 'QUESTION_IMPORT' }));
  });

  it('re-uploading the same file adds nothing (duplicates are skipped)', async () => {
    mocks.questionFind.mockReturnValue({
      select: () => ({
        lean: () =>
          Promise.resolve([
            { text: 'Q one', type: 'single_choice', subjectId: SUBJECT_ID, educationLevel: 'Class 5' },
            { text: 'Q two', type: 'single_choice', subjectId: SUBJECT_ID, educationLevel: 'Class 5' },
          ]),
      }),
    });
    const r = await importQuestionsCsv(actor, csv, false);
    expect(r.imported).toBe(0);
    expect(r.duplicates).toBe(2);
    expect(mocks.insertMany).not.toHaveBeenCalled();
  });

  it('refuses a file that is not UTF-8', async () => {
    await expect(importQuestionsCsv(actor, `${HEADER}\n\uFFFD\uFFFD\uFFFD\uFFFD,x`, true)).rejects.toThrow(/UTF-8/);
  });
});

describe('import routes', () => {
  const token = (role: 'player' | 'teacher') => generateAccessToken({ userId: actor.userId, role });

  it('require staff: anonymous 401, player 403', async () => {
    expect((await request(app).get('/api/questions/import/template')).status).toBe(401);
    const asPlayer = await request(app).get('/api/questions/import/template').set('Authorization', `Bearer ${token('player')}`);
    expect(asPlayer.status).toBe(403);
  });

  it('lets a teacher download the template as CSV', async () => {
    const res = await request(app).get('/api/questions/import/template').set('Authorization', `Bearer ${token('teacher')}`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toContain('gyan-question-template.csv');
    expect(res.text).toContain('text,type,correct_answers');
  });

  it('rejects an upload with no file', async () => {
    const res = await request(app).post('/api/questions/import').set('Authorization', `Bearer ${token('teacher')}`);
    expect(res.status).toBe(400);
  });

  it('rejects non-CSV files', async () => {
    const res = await request(app)
      .post('/api/questions/import')
      .set('Authorization', `Bearer ${token('teacher')}`)
      .attach('file', Buffer.from('hello'), { filename: 'notes.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(400);
  });

  it('runs a dry run by default and reports problems without saving', async () => {
    mocks.subjectFind.mockReturnValue({ select: () => ({ lean: () => Promise.resolve([{ _id: SUBJECT_ID, code: 'SCI' }]) }) });
    mocks.categoryFind.mockReturnValue({ select: () => ({ lean: () => Promise.resolve([{ name: 'Class 5' }]) }) });
    mocks.questionFind.mockReturnValue({ select: () => ({ lean: () => Promise.resolve([]) }) });
    const body = [HEADER, 'Q one,single_choice,A1,B1,,,A,SCI,Class 5,easy'].join('\n');
    const res = await request(app)
      .post('/api/questions/import')
      .set('Authorization', `Bearer ${token('teacher')}`)
      .attach('file', Buffer.from(body), { filename: 'q.csv', contentType: 'text/csv' });
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ dryRun: true, imported: 0, valid: 1 });
  });
});
