import mongoose from 'mongoose';
import { Question } from '../models/Question.js';
import { Subject } from '../models/Subject.js';
import { Category } from '../models/Category.js';
import { AppError } from '../utils/AppError.js';
import { normalizeAnswer, isTextQuestionType } from '../utils/answerMatch.js';
import { createQuestionSchema } from '../validators/question.validator.js';
import { logAudit } from './audit.service.js';
import type { AuthPayload } from '../types/index.js';

/** Bulk import of questions from a CSV file (Excel: File > Save As > CSV UTF-8). */
export const IMPORT_MAX_ROWS = 500;

const OPTION_COLUMNS = ['option_a', 'option_b', 'option_c', 'option_d', 'option_e', 'option_f'] as const;
const REQUIRED_COLUMNS = ['text', 'type', 'correct_answers', 'subject_code', 'education_level'] as const;
const KNOWN_COLUMNS: readonly string[] = [
  ...REQUIRED_COLUMNS,
  ...OPTION_COLUMNS,
  'difficulty',
  'points',
  'time_limit',
  'explanation',
  'tags',
  'status',
];

// ─── CSV parsing (RFC 4180: quotes, commas and line breaks inside quotes, "" escapes) ───

export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  // Drop completely blank lines
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

const csvCell = (value: string) => (/[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

/** Downloadable template. The BOM makes Excel open Hindi and Marathi text correctly. */
export function buildTemplateCsv(): string {
  const header = [...KNOWN_COLUMNS];
  const example = (cells: Record<string, string>) => header.map((h) => csvCell(cells[h] ?? '')).join(',');
  const lines = [
    header.join(','),
    example({
      text: 'Which planet is known as the Red Planet?', type: 'single_choice', option_a: 'Venus', option_b: 'Mars', option_c: 'Jupiter',
      option_d: 'Saturn', correct_answers: 'B', subject_code: 'SCI', education_level: 'Class 6', difficulty: 'easy', points: '100',
      time_limit: '30', explanation: 'Iron oxide on its surface makes it look red.', tags: 'space|planets', status: 'published',
    }),
    example({
      text: 'The capital of India is ____.', type: 'fill_blank', correct_answers: 'New Delhi|Delhi', subject_code: 'GK',
      education_level: 'Class 5', difficulty: 'easy',
    }),
    example({
      text: 'Which are prime numbers?', type: 'multiple_correct', option_a: '2', option_b: '4', option_c: '7', option_d: '9',
      correct_answers: 'A|C', subject_code: 'MATH', education_level: 'Class 7', difficulty: 'medium',
    }),
  ];
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

// ─── Validation ───

export interface ImportContext {
  /** lower-case subject code -> subject id */
  subjects: Map<string, string>;
  /** lower-case level -> canonical level name */
  levels: Map<string, string>;
  /** duplicate keys already in the bank */
  existingKeys: Set<string>;
}

export interface ParsedQuestion {
  text: string;
  type: string;
  options: Array<{ id: string; text: string }>;
  correctAnswers: string[];
  explanation?: string;
  subjectId: string;
  difficulty: string;
  educationLevel: string;
  points?: number;
  timeLimit?: number;
  tags?: string[];
  status?: string;
}

export interface ImportRowResult {
  /** Spreadsheet row number (the header is row 1) */
  row: number;
  status: 'ok' | 'error' | 'duplicate';
  errors: string[];
  text: string;
  question?: ParsedQuestion;
}

export interface ImportReport {
  total: number;
  valid: number;
  invalid: number;
  duplicates: number;
  rows: ImportRowResult[];
}

export function duplicateKey(level: string, subjectId: string, type: string, text: string): string {
  return `${level.toLowerCase()}|${subjectId}|${type}|${normalizeAnswer(text)}`;
}

const normHeader = (h: string) => h.trim().toLowerCase().replace(/[\s-]+/g, '_');
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function splitList(value: string, separators: RegExp): string[] {
  return value.split(separators).map((s) => s.trim()).filter(Boolean);
}

export function validateImportTable(table: string[][], ctx: ImportContext): ImportReport {
  if (table.length === 0) throw AppError.badRequest('The file is empty.');

  const headers = table[0].map(normHeader);
  const missing = REQUIRED_COLUMNS.filter((c) => !headers.includes(c));
  if (missing.length > 0) {
    throw AppError.badRequest(`Missing required column(s): ${missing.join(', ')}. Download the template to see the layout.`);
  }
  const unknown = headers.filter((h) => h !== '' && !KNOWN_COLUMNS.includes(h));
  if (unknown.length > 0) {
    throw AppError.badRequest(`Unknown column(s): ${unknown.join(', ')}. Download the template to see the layout.`);
  }

  const dataRows = table.slice(1);
  if (dataRows.length === 0) throw AppError.badRequest('The file has a header but no questions.');
  if (dataRows.length > IMPORT_MAX_ROWS) {
    throw AppError.badRequest(`A file can have at most ${IMPORT_MAX_ROWS} questions (this one has ${dataRows.length}). Split it into smaller files.`);
  }

  const seenInFile = new Set<string>();
  const rows: ImportRowResult[] = dataRows.map((cells, i) => {
    const rowNumber = i + 2;
    const get = (col: string) => (cells[headers.indexOf(col)] ?? '').trim();
    const errors: string[] = [];
    const text = get('text');
    const fail = (msg: string) => errors.push(msg);

    const type = get('type').toLowerCase().replace(/[\s-]+/g, '_');
    const level = ctx.levels.get(get('education_level').toLowerCase());
    const subjectId = ctx.subjects.get(get('subject_code').toLowerCase());
    if (!text) fail('Question text is empty.');
    if (!level) fail(`Unknown education level "${get('education_level')}".`);
    if (!subjectId) fail(`Unknown subject code "${get('subject_code')}".`);

    let options: Array<{ id: string; text: string }> = [];
    let correctAnswers: string[] = [];

    if (type === 'text_answer' || type === 'fill_blank') {
      correctAnswers = splitList(get('correct_answers'), /\|/);
      if (OPTION_COLUMNS.some((c) => get(c) !== '')) fail('Typed-answer questions must not have options.');
    } else if (type === 'single_choice' || type === 'multiple_correct' || type === 'true_false') {
      if (type === 'true_false') {
        options = [{ id: 'A', text: 'True' }, { id: 'B', text: 'False' }];
        correctAnswers = splitList(get('correct_answers'), /[|;,\s]+/).map((a) =>
          a.toLowerCase() === 'true' ? 'A' : a.toLowerCase() === 'false' ? 'B' : a.toUpperCase()
        );
      } else {
        OPTION_COLUMNS.forEach((col, idx) => {
          if (get(col) !== '') options.push({ id: LETTERS[idx], text: get(col) });
        });
        correctAnswers = splitList(get('correct_answers'), /[|;,\s]+/).map((a) => a.toUpperCase());
        // Options must be filled from A without gaps, or letters would not line up for the teacher
        const used = options.map((o) => o.id).join('');
        if (used !== LETTERS.slice(0, options.length).join('')) fail('Fill options in order from option_a with no gaps.');
      }
    } else if (type === 'image_question') {
      fail('Image questions cannot be imported; add them one at a time.');
    } else {
      fail(`Unknown type "${get('type')}". Use single_choice, multiple_correct, true_false, text_answer or fill_blank.`);
    }

    const toInt = (col: string, label: string): number | undefined => {
      if (get(col) === '') return undefined;
      const n = Number(get(col));
      if (!Number.isInteger(n)) {
        fail(`${label} must be a whole number.`);
        return undefined;
      }
      return n;
    };

    const candidate = {
      text,
      type,
      options,
      correctAnswers,
      explanation: get('explanation') || undefined,
      subjectId: subjectId ?? '',
      difficulty: (get('difficulty') || 'medium').toLowerCase(),
      educationLevel: level ?? '',
      points: toInt('points', 'Points'),
      timeLimit: toInt('time_limit', 'Time limit'),
      tags: get('tags') ? splitList(get('tags'), /[|;]/) : undefined,
      status: get('status') ? get('status').toLowerCase() : undefined,
    };

    if (errors.length === 0) {
      const parsed = createQuestionSchema.safeParse(candidate);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) fail(`${issue.path.join('.') || 'row'}: ${issue.message}`);
      } else if (!isTextQuestionType(type)) {
        const ids = new Set(options.map((o) => o.id));
        for (const a of correctAnswers) if (!ids.has(a)) fail(`Correct answer "${a}" is not one of the options.`);
        if ((type === 'single_choice' || type === 'true_false') && correctAnswers.length !== 1) fail(`${type} needs exactly one correct answer.`);
      }
    }

    if (errors.length > 0) return { row: rowNumber, status: 'error', errors, text };

    const key = duplicateKey(candidate.educationLevel, candidate.subjectId, type, text);
    if (ctx.existingKeys.has(key) || seenInFile.has(key)) {
      return {
        row: rowNumber,
        status: 'duplicate',
        errors: [ctx.existingKeys.has(key) ? 'Already in the question bank.' : 'Repeated earlier in this file.'],
        text,
      };
    }
    seenInFile.add(key);
    return { row: rowNumber, status: 'ok', errors: [], text, question: candidate as ParsedQuestion };
  });

  return {
    total: rows.length,
    valid: rows.filter((r) => r.status === 'ok').length,
    invalid: rows.filter((r) => r.status === 'error').length,
    duplicates: rows.filter((r) => r.status === 'duplicate').length,
    rows,
  };
}

// ─── Orchestration ───

async function buildContext(table: string[][]): Promise<ImportContext> {
  const headers = (table[0] ?? []).map(normHeader);
  const codeIdx = headers.indexOf('subject_code');
  const levelIdx = headers.indexOf('education_level');
  const codes = new Set(table.slice(1).map((r) => (r[codeIdx] ?? '').trim().toLowerCase()).filter(Boolean));
  const levels = new Set(table.slice(1).map((r) => (r[levelIdx] ?? '').trim().toLowerCase()).filter(Boolean));

  const [subjects, categories] = await Promise.all([
    Subject.find({}).select('code').lean(),
    Category.find({}).select('name').lean(),
  ]);
  const subjectMap = new Map(subjects.filter((s) => codes.has(s.code.toLowerCase())).map((s) => [s.code.toLowerCase(), s._id.toString()]));
  const levelMap = new Map(categories.map((c) => [c.name.toLowerCase(), c.name]));

  const existing = await Question.find({
    subjectId: { $in: Array.from(subjectMap.values()).map((id) => new mongoose.Types.ObjectId(id)) },
    educationLevel: { $in: Array.from(levels).map((l) => levelMap.get(l)).filter((l): l is string => Boolean(l)) },
  })
    .select('text type subjectId educationLevel')
    .lean();
  const existingKeys = new Set(existing.map((q) => duplicateKey(q.educationLevel, q.subjectId.toString(), q.type, q.text)));

  return { subjects: subjectMap, levels: levelMap, existingKeys };
}

/**
 * Check (dryRun) or import a CSV. Nothing is written on a dry run. A real import saves only the valid,
 * non-duplicate rows, so re-uploading the same file adds nothing.
 */
export async function importQuestionsCsv(actor: AuthPayload, csvText: string, dryRun: boolean, ipAddress?: string) {
  if ((csvText.match(/\uFFFD/g) ?? []).length > 3) {
    throw AppError.badRequest('The file is not UTF-8. In Excel choose File > Save As > "CSV UTF-8".');
  }
  const table = parseCsv(csvText);
  if (table.length > IMPORT_MAX_ROWS + 1) {
    throw AppError.badRequest(`A file can have at most ${IMPORT_MAX_ROWS} questions (this one has ${table.length - 1}). Split it into smaller files.`);
  }
  const ctx = await buildContext(table);
  const report = validateImportTable(table, ctx);

  let imported = 0;
  if (!dryRun && report.valid > 0) {
    const docs = report.rows
      .filter((r): r is ImportRowResult & { question: ParsedQuestion } => r.status === 'ok' && r.question !== undefined)
      .map((r) => ({
        ...r.question,
        points: r.question.points ?? 100,
        timeLimit: r.question.timeLimit ?? 30,
        status: r.question.status ?? 'published',
        createdBy: actor.userId,
      }));
    const created = await Question.insertMany(docs);
    imported = created.length;
    await logAudit({
      userId: actor.userId,
      action: 'QUESTION_IMPORT',
      entityType: 'Question',
      details: { imported, skippedInvalid: report.invalid, skippedDuplicates: report.duplicates },
      ipAddress,
    });
  }

  return { dryRun, imported, ...report };
}
