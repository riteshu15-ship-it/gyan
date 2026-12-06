// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it, expect } from 'vitest';

/**
 * Acceptance guard: colours live only in index.css and tailwind.config.ts.
 * Components must use the semantic tokens (bg-surface, text-ink, bg-primary, ...).
 */
const root = __dirname;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(tsx?|jsx?)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [full] : [];
  });
}

const files = sourceFiles(root);

const paletteClass = new RegExp(
  '(?<![\\w-])(?:[a-z-]+:)*(?:bg|text|border|ring|divide|fill|stroke|from|via|to|outline|shadow|placeholder)-' +
    '(?:white|black|slate|gray|zinc|neutral|stone|navy|electric|brand|indigo|violet|purple|fuchsia|pink|rose|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue)(?![\\w])'
);
const hexOrRgb = /#[0-9a-fA-F]{3,8}\b|\brgba?\(\s*\d|\bhsla?\(/;

describe('design tokens are the only source of colour', () => {
  it('finds source files to scan', () => {
    expect(files.length).toBeGreaterThan(40);
  });

  it('uses no raw Tailwind palette classes in components or pages', () => {
    const offenders = files.filter((f) => paletteClass.test(readFileSync(f, 'utf8'))).map((f) => relative(root, f));
    expect(offenders).toEqual([]);
  });

  it('has no hex, rgb or hsl colour literals in components or pages', () => {
    const offenders = files.filter((f) => hexOrRgb.test(readFileSync(f, 'utf8'))).map((f) => relative(root, f));
    expect(offenders).toEqual([]);
  });

  it('has no gradients or glass blur on content (flat surfaces only)', () => {
    const offenders = files
      .filter((f) => /bg-gradient-to|backdrop-blur/.test(readFileSync(f, 'utf8')))
      .map((f) => relative(root, f));
    expect(offenders).toEqual([]);
  });
});
