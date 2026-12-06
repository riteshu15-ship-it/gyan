import { describe, it, expect } from 'vitest';
import { isAcceptedAnswer, normalizeAnswer, isTextQuestionType } from '../src/utils/answerMatch.js';
import { gradeAnswer } from '../src/services/grading.service.js';
import { createQuestionSchema } from '../src/validators/question.validator.js';
import { submitAnswerSchema } from '../src/validators/quiz.validator.js';

describe('typed answer matching', () => {
  it('ignores case, spaces and punctuation', () => {
    expect(isAcceptedAnswer('  new   DELHI ', ['New Delhi'])).toBe(true);
    expect(isAcceptedAnswer('U.S.A.', ['USA'])).toBe(true);
    expect(isAcceptedAnswer('H2O!', ['h2o'])).toBe(true);
    expect(isAcceptedAnswer('Mumbai', ['Delhi'])).toBe(false);
  });

  it('accepts any answer on the list', () => {
    expect(isAcceptedAnswer('Bombay', ['Mumbai', 'Bombay'])).toBe(true);
  });

  it('is digit-aware: other scripts and number formatting', () => {
    expect(isAcceptedAnswer('२५', ['25'])).toBe(true); // Devanagari digits
    expect(isAcceptedAnswer('25', ['२५'])).toBe(true);
    expect(isAcceptedAnswer('٣', ['3'])).toBe(true); // Arabic-Indic
    expect(isAcceptedAnswer('1,000', ['1000'])).toBe(true);
    expect(isAcceptedAnswer('0.50', ['.5'])).toBe(true);
    expect(isAcceptedAnswer('1000.0', ['1000'])).toBe(true);
    expect(isAcceptedAnswer('26', ['25'])).toBe(false);
    expect(isAcceptedAnswer('12', ['1.2'])).toBe(false);
  });

  it('keeps Hindi and Marathi vowel signs so wrong answers do not pass', () => {
    expect(isAcceptedAnswer('दिल्ली', ['दिल्ली'])).toBe(true);
    expect(isAcceptedAnswer('दिल्ली', ['दल्ली'])).toBe(false); // missing the ि matra
    expect(isAcceptedAnswer('कि', ['क'])).toBe(false);
    expect(isAcceptedAnswer('मुंबई', ['मुम्बई'])).toBe(false);
  });

  it('ignores zero-width joiners that differ between keyboards', () => {
    expect(isAcceptedAnswer('क्\u200dष', ['क्ष'])).toBe(true);
    expect(isAcceptedAnswer('नमस्ते', ['न\u200cमस्ते'])).toBe(true);
  });

  it('matches Devanagari with spaces and a danda removed', () => {
    expect(isAcceptedAnswer('नई दिल्ली।', ['नई दिल्ली'])).toBe(true);
  });

  it('never accepts an empty answer, even if the key is empty-ish', () => {
    expect(isAcceptedAnswer('', ['Delhi'])).toBe(false);
    expect(isAcceptedAnswer('   ', ['Delhi'])).toBe(false);
    expect(isAcceptedAnswer('...', ['!!!'])).toBe(false);
  });

  it('normalises to a stable form', () => {
    expect(normalizeAnswer('Ａｂｃ１２３')).toBe('abc123'); // full-width
    expect(isTextQuestionType('fill_blank')).toBe(true);
    expect(isTextQuestionType('single_choice')).toBe(false);
  });
});

describe('grading typed answers', () => {
  const cfg = { speedBonusMax: 0, penaltyWrong: 0 };
  const q = { type: 'text_answer', correctAnswers: ['Mumbai', 'Bombay'], points: 10 };

  it('awards points for an accepted typed answer', () => {
    expect(gradeAnswer(q, [' bombay '], 5, 30, cfg)).toMatchObject({ isCorrect: true, scoreAwarded: 10 });
  });

  it('marks a wrong typed answer incorrect and applies the wrong-answer penalty', () => {
    expect(gradeAnswer(q, ['Pune'], 5, 30, { speedBonusMax: 0, penaltyWrong: 2 })).toMatchObject({ isCorrect: false, scoreAwarded: -2 });
  });

  it('treats a blank answer as skipped, never penalised', () => {
    expect(gradeAnswer(q, ['   '], 5, 30, { speedBonusMax: 0, penaltyWrong: 2 })).toMatchObject({ isCorrect: false, scoreAwarded: 0 });
  });

  it('still adds the speed bonus to correct typed answers', () => {
    const r = gradeAnswer({ ...q, type: 'fill_blank' }, ['Mumbai'], 0, 30, { speedBonusMax: 5, penaltyWrong: 0 });
    expect(r.speedBonusAwarded).toBe(5);
    expect(r.scoreAwarded).toBe(15);
  });

  it('leaves choice-question grading unchanged', () => {
    expect(gradeAnswer({ type: 'single_choice', correctAnswers: ['B'], points: 4 }, ['B'], 1, 30, cfg).isCorrect).toBe(true);
    expect(gradeAnswer({ type: 'single_choice', correctAnswers: ['B'], points: 4 }, ['A'], 1, 30, cfg).isCorrect).toBe(false);
  });
});

describe('typed question validation', () => {
  const base = { subjectId: 'abc', difficulty: 'easy', educationLevel: 'Class 5' } as const;

  it('accepts a typed question with no options', () => {
    const r = createQuestionSchema.safeParse({ ...base, text: 'Capital of India?', type: 'text_answer', correctAnswers: ['New Delhi', 'Delhi'] });
    expect(r.success).toBe(true);
  });

  it('rejects options on a typed question', () => {
    const r = createQuestionSchema.safeParse({
      ...base, text: 'Capital of India?', type: 'text_answer', correctAnswers: ['Delhi'], options: [{ id: 'A', text: 'x' }, { id: 'B', text: 'y' }],
    });
    expect(r.success).toBe(false);
  });

  it('requires a ____ blank for fill-in-the-blank', () => {
    expect(createQuestionSchema.safeParse({ ...base, text: 'The capital is Delhi', type: 'fill_blank', correctAnswers: ['Delhi'] }).success).toBe(false);
    expect(createQuestionSchema.safeParse({ ...base, text: 'The capital of India is ____.', type: 'fill_blank', correctAnswers: ['Delhi'] }).success).toBe(true);
  });

  it('requires at least one accepted answer', () => {
    expect(createQuestionSchema.safeParse({ ...base, text: 'Capital of India?', type: 'text_answer', correctAnswers: [] }).success).toBe(false);
  });

  it('still requires two options for choice questions', () => {
    expect(createQuestionSchema.safeParse({ ...base, text: 'Pick one', type: 'single_choice', correctAnswers: ['A'], options: [{ id: 'A', text: 'x' }] }).success).toBe(false);
  });

  it('lets an answer carry typed text', () => {
    const r = submitAnswerSchema.safeParse({ questionId: '64f1234567890abcdef12345', typedAnswer: 'Delhi' });
    expect(r.success).toBe(true);
    expect(submitAnswerSchema.safeParse({ questionId: '64f1234567890abcdef12345', typedAnswer: 'x'.repeat(201) }).success).toBe(false);
  });
});
