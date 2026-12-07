import { describe, it, expect } from 'vitest';
import { RACES, SPORT_TINT, SPORT_ICON, defaultDistance } from './races';
import { SECTION_KEYS, BRIEFING_PHASES } from './types';

describe('RACES dataset', () => {
  it('has at least 40 races', () => {
    expect(RACES.length).toBeGreaterThanOrEqual(40);
  });

  it('all races have unique slugs', () => {
    const slugs = RACES.map((r) => r.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('all races have valid websites starting with https://', () => {
    for (const race of RACES) {
      expect(race.website, `${race.slug} website`).toMatch(/^https:\/\//);
    }
  });

  it('all races have month between 1 and 12', () => {
    for (const race of RACES) {
      expect(race.month, `${race.slug} month`).toBeGreaterThanOrEqual(1);
      expect(race.month).toBeLessThanOrEqual(12);
    }
  });

  it('every sport has a tint and icon', () => {
    const sports = [...new Set(RACES.map((r) => r.sport))];
    for (const sport of sports) {
      expect(SPORT_TINT[sport]).toBeDefined();
      expect(SPORT_ICON[sport]).toBeDefined();
    }
  });

  it('every race has a non-empty description and country flag', () => {
    for (const race of RACES) {
      expect(race.description.length).toBeGreaterThan(20);
      expect(race.countryFlag).toMatch(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
    }
  });
});

describe('defaultDistance', () => {
  it('returns IRONMAN distance for triathlon', () => {
    expect(defaultDistance('triathlon')).toContain('226');
  });

  it('returns marathon distance for marathon', () => {
    expect(defaultDistance('marathon')).toContain('42');
  });

  it('returns HYROX format', () => {
    expect(defaultDistance('hyrox')).toMatch(/Run.*Stations/i);
  });

  it('returns empty string for "other"', () => {
    expect(defaultDistance('other')).toBe('');
  });
});

describe('BRIEFING_PHASES configuration', () => {
  it('covers all 9 section keys exactly once', () => {
    const flat = BRIEFING_PHASES.flatMap((p) => p.sections);
    expect(flat.sort()).toEqual([...SECTION_KEYS].sort());
  });

  it('has 3 phases (pre / travel / local)', () => {
    expect(BRIEFING_PHASES.map((p) => p.id)).toEqual(['pre', 'travel', 'local']);
  });
});

describe('flags', () => {
  it('every race country has an SVG flag in public/flags', async () => {
    const { existsSync } = await import('node:fs');
    const iso: Record<string, string> = (await import('@/data/country-iso.json')).default;
    for (const race of RACES) {
      const code = iso[race.country];
      expect(code, race.country).toMatch(/^[A-Z]{2}$/);
      expect(existsSync(`public/flags/${code.toLowerCase()}.svg`), race.country).toBe(true);
    }
  });
});
