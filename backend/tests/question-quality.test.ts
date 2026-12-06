import { describe, it, expect } from 'vitest';
import { classifyQuestion, MIN_RESPONSES } from '../src/utils/questionQuality.js';

describe('question quality flags', () => {
  it('stays silent until there are enough answers', () => {
    expect(classifyQuestion(MIN_RESPONSES - 1, 0, 0)).toBe('not_enough_data');
    expect(classifyQuestion(0, 0, 0)).toBe('not_enough_data');
  });

  it('flags a question almost nobody gets right as a possible wrong answer key', () => {
    expect(classifyQuestion(20, 1, 0)).toBe('check_answer_key');
    expect(classifyQuestion(20, 0, 0)).toBe('check_answer_key');
  });

  it('separates hard from broken', () => {
    expect(classifyQuestion(20, 6, 0)).toBe('very_hard'); // 30% correct
    expect(classifyQuestion(20, 3, 0)).toBe('very_hard'); // exactly 15% is hard, not broken (the key flag is below 15%)
    expect(classifyQuestion(20, 2, 0)).toBe('check_answer_key'); // 10%
  });

  it('flags questions students skip a lot', () => {
    expect(classifyQuestion(20, 10, 8)).toBe('often_skipped');
  });

  it('flags a question everyone gets right as very easy', () => {
    expect(classifyQuestion(40, 40, 0)).toBe('very_easy');
    expect(classifyQuestion(40, 39, 0)).toBe('very_easy'); // 97.5% is above the 95% line
    expect(classifyQuestion(40, 38, 0)).toBe('ok'); // exactly 95% is not above it
  });

  it('says ok for a healthy spread', () => {
    expect(classifyQuestion(30, 18, 1)).toBe('ok');
  });
});
