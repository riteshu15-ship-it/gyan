/**
 * Matching for typed answers (text_answer and fill_blank questions).
 *
 * A student's answer is accepted when, after normalising both sides, it equals any answer on the
 * teacher's accepted list. Normalising makes matching forgiving about things that are not mistakes:
 *   - upper/lower case                 "Delhi" = "delhi"
 *   - spaces                           "new delhi" = "newdelhi"
 *   - punctuation and symbols          "U.S.A." = "USA", "H2O!" = "H2O"
 *   - digit scripts                    "२५" (Devanagari) = "25"
 *   - number formatting                "1,000" = "1000", "0.50" = ".5" = "0.5"
 *   - invisible joiners (ZWJ / ZWNJ)   which differ between Hindi/Marathi keyboards
 *
 * It deliberately does NOT strip combining marks. In Devanagari the vowel signs (matras), anusvara
 * and nukta are combining marks, so removing them would turn "कि" into "क" and make wrong answers pass.
 */

const DIGIT_BLOCKS: ReadonlyArray<number> = [
  0x0660, // Arabic-Indic
  0x06f0, // Extended Arabic-Indic (Persian/Urdu)
  0x0966, // Devanagari (Hindi, Marathi)
  0x09e6, // Bengali
  0x0a66, // Gurmukhi
  0x0ae6, // Gujarati
  0x0b66, // Odia
  0x0be6, // Tamil
  0x0c66, // Telugu
  0x0ce6, // Kannada
  0x0d66, // Malayalam
];

/** Convert any supported script's digits to ASCII 0-9 and fold full-width forms. */
function toAsciiDigits(input: string): string {
  let out = '';
  for (const ch of input.normalize('NFKC')) {
    const code = ch.codePointAt(0) ?? 0;
    const block = DIGIT_BLOCKS.find((start) => code >= start && code <= start + 9);
    out += block === undefined ? ch : String(code - block);
  }
  return out;
}

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)$/;

/** Canonical text used for comparing answers. */
export function normalizeAnswer(raw: string): string {
  const folded = toAsciiDigits(raw)
    .replace(/[\u200b-\u200d\u2060\ufeff]/g, '') // zero-width space/joiners
    .toLowerCase()
    .trim();

  // "1,000", "1 000" and "1000.0" are the same number
  const compact = folded.replace(/[\s,]/g, '');
  if (NUMBER.test(compact)) {
    const n = Number(compact);
    if (Number.isFinite(n)) return `#${n}`;
  }

  // Remove whitespace, punctuation and symbols; keep letters, digits and combining marks
  return folded.replace(/[\s\p{P}\p{S}]/gu, '');
}

/** True when the typed answer matches any accepted answer. Empty input never matches. */
export function isAcceptedAnswer(typed: string, accepted: readonly string[]): boolean {
  const candidate = normalizeAnswer(typed);
  if (candidate === '' || candidate === '#') return false;
  return accepted.some((a) => {
    const target = normalizeAnswer(a);
    return target !== '' && target === candidate;
  });
}

/** Question types answered by typing instead of picking options. */
export const TEXT_QUESTION_TYPES: readonly string[] = ['text_answer', 'fill_blank'];

export function isTextQuestionType(type: string): boolean {
  return TEXT_QUESTION_TYPES.includes(type);
}
