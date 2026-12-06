// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

/**
 * Guards the design tokens in index.css: every text/background pair we use must meet WCAG AA
 * (4.5:1 for normal text) and form-control borders must meet 3:1, in light AND dark mode.
 */
const css = readFileSync(resolve(__dirname, 'index.css'), 'utf8');

type Tokens = Record<string, [number, number, number]>;

function readBlock(selector: ':root' | '.dark'): Tokens {
  const start = css.indexOf(`  ${selector} {`);
  if (start === -1) throw new Error(`${selector} block not found in index.css`);
  const end = css.indexOf('\n  }', start);
  const block = css.slice(start, end);
  const tokens: Tokens = {};
  for (const m of block.matchAll(/--c-([a-z-]+):\s*(\d+)\s+(\d+)\s+(\d+);/g)) {
    tokens[m[1]] = [Number(m[2]), Number(m[3]), Number(m[4])];
  }
  return tokens;
}

function luminance([r, g, b]: [number, number, number]): number {
  const f = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function ratio(a: [number, number, number], b: [number, number, number]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const light = readBlock(':root');
const dark = { ...light, ...readBlock('.dark') };

const textPairs: Array<[string, string]> = [
  ['ink', 'page'], ['ink', 'surface'], ['ink', 'surface-muted'],
  ['ink-body', 'page'], ['ink-body', 'surface'], ['ink-body', 'surface-muted'],
  ['ink-muted', 'page'], ['ink-muted', 'surface'], ['ink-muted', 'surface-muted'],
  ['primary', 'surface'], ['primary', 'primary-soft'],
  ['primary-on', 'primary'], ['primary-on', 'primary-hover'], ['primary-on', 'primary-pressed'],
  ['accent-text', 'accent-soft'], ['accent-text', 'surface'], ['accent-on', 'accent'],
  ['success', 'success-soft'], ['success', 'surface'],
  ['warning', 'warning-soft'], ['warning', 'surface'],
  ['danger-text', 'danger-soft'], ['danger-text', 'surface'],
  ['danger-on', 'danger'],
  ['info', 'info-soft'], ['info', 'surface'],
];

describe.each([['light', light], ['dark', dark]] as Array<[string, Tokens]>)('%s tokens', (_mode, t) => {
  it('defines every token the pairs use', () => {
    for (const [fg, bg] of textPairs) {
      expect(t[fg], `missing --c-${fg}`).toBeDefined();
      expect(t[bg], `missing --c-${bg}`).toBeDefined();
    }
  });

  it.each(textPairs)('%s on %s meets 4.5:1', (fg, bg) => {
    expect(ratio(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it('form control borders meet 3:1 against the surface and the page', () => {
    expect(ratio(t['line-strong'], t['surface'])).toBeGreaterThanOrEqual(3);
    expect(ratio(t['line-strong'], t['page'])).toBeGreaterThanOrEqual(3);
  });

  it('white text on the hero panel meets 4.5:1', () => {
    expect(ratio([255, 255, 255], t['hero'])).toBeGreaterThanOrEqual(4.5);
  });

  it('accent fill meets 3:1 on the surface (icons and borders)', () => {
    expect(ratio(t['accent'], t['surface'])).toBeGreaterThanOrEqual(3);
  });
});
