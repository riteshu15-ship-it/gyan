/**
 * Question quality signal for teachers.
 *
 * "Percent correct" alone cannot tell a hard question from a broken one, so we flag the patterns that
 * usually mean something is wrong. With fewer than MIN_RESPONSES answers we say nothing, because a few
 * students make any question look good or bad.
 */
export const MIN_RESPONSES = 10;

export type QuestionQuality = 'not_enough_data' | 'check_answer_key' | 'very_hard' | 'very_easy' | 'often_skipped' | 'ok';

export function classifyQuestion(responses: number, correct: number, skipped: number): QuestionQuality {
  if (responses < MIN_RESPONSES) return 'not_enough_data';
  const correctRate = correct / responses;
  const skippedRate = skipped / responses;
  // Almost nobody gets it right: often a wrong answer key or an unclear question
  if (correctRate < 0.15) return 'check_answer_key';
  if (skippedRate > 0.3) return 'often_skipped';
  if (correctRate < 0.4) return 'very_hard';
  // Nearly everyone gets it right: adds nothing to tell students apart
  if (correctRate > 0.95) return 'very_easy';
  return 'ok';
}
