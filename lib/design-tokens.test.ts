import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync('app/globals.css', 'utf8');

function luminance(token: string): number {
  const match = css.match(new RegExp(`--${token}: (\\d+) (\\d+) (\\d+);`));
  if (!match) throw new Error(`token --${token} not found`);
  const [r, g, b] = match.slice(1).map((c) => {
    const v = Number(c) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? sources(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
  );
}

describe('design tokens', () => {
  it.each([
    ['ink', 'paper'],
    ['ink', 'surface'],
    ['ink', 'sunken'],
    ['ink', 'lime'],
    ['ink', 'lime-strong'],
    ['ink', 'lime-soft'],
    ['muted', 'paper'],
    ['muted', 'surface'],
    ['muted', 'sunken'],
    ['muted', 'lime-soft'],
    ['moss', 'paper'],
    ['moss', 'surface'],
    ['danger', 'danger-soft'],
    ['caution', 'caution-soft'],
    ['paper', 'forest'],
    ['lime', 'forest'],
    ['muted-on-dark', 'forest'],
  ])('%s text on %s meets WCAG AA (4.5:1)', (text, background) => {
    expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['paper', 'surface'])('control edges on %s meet 3:1', (background) => {
    expect(contrast('control', background)).toBeGreaterThanOrEqual(3);
  });

  // These classes generate no CSS (see tailwind.config.ts), so a stray one would be invisible.
  it('pages and components use tokens, not the default Tailwind palette', () => {
    const raw =
      /\b(?:text|bg|border|ring|from|via|to|divide|decoration)-(?:zinc|gray|slate|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|pink|rose)-\d{2,3}\b|\brounded-(?:xl|2xl|3xl)\b|\btext-\[\d+px\]/;
    const offenders = [...sources('app'), ...sources('components')].filter((f) => raw.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
