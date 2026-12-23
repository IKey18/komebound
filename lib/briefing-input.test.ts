import { describe, it, expect } from 'vitest';
import { parseBriefingInput, sanitizeField } from './briefing-input';

const NOW = new Date('2026-12-18T03:00:00Z');

const valid = {
  raceName: 'IRONMAN Texas',
  departureCountry: '日本',
  departureCity: '東京',
  sport: 'triathlon',
  passportCountry: '日本',
};

describe('the host country', () => {
  const unlisted = { ...valid, raceName: 'Desert Night Run' };
  it('is needed for an unlisted race, from the list or as unknown', () => {
    for (const raceCountry of [undefined, '', 'Atlantis', 'constructor', 3]) {
      expect(parseBriefingInput({ ...unlisted, raceCountry }, NOW).ok, String(raceCountry)).toBe(false);
    }
    for (const raceCountry of ['Vietnam', 'unknown']) {
      expect(parseBriefingInput({ ...unlisted, raceCountry }, NOW)).toMatchObject({ ok: true, input: { raceCountry } });
    }
  });

  it('is dropped for a listed one, whose country is on file', () => {
    const parsed = parseBriefingInput({ ...valid, raceCountry: 'Vietnam' }, NOW);
    expect(parsed.ok && 'raceCountry' in parsed.input).toBe(false);
  });
});

describe('sanitizeField', () => {
  it('removes prompt-delimiter characters and collapses whitespace', () => {
    expect(sanitizeField('  IRONMAN\n<b>Texas</b> `x` ')).toBe('IRONMAN bTexas/b x');
  });

  it('caps length at 120 characters', () => {
    expect(sanitizeField('a'.repeat(500))).toHaveLength(120);
  });

  it('returns an empty string for non-strings', () => {
    expect(sanitizeField(123)).toBe('');
    expect(sanitizeField(undefined)).toBe('');
  });
});

describe('parseBriefingInput', () => {
  it('accepts a valid body', () => {
    const result = parseBriefingInput(valid);
    expect(result).toEqual({ ok: true, input: { ...valid, travelDate: undefined } });
  });

  it('accepts a YYYY-MM-DD travel date and treats empty as unset', () => {
    expect(parseBriefingInput({ ...valid, travelDate: '2027-05-09' }, NOW)).toMatchObject({
      ok: true,
      input: { travelDate: '2027-05-09' },
    });
    expect(parseBriefingInput({ ...valid, travelDate: '' })).toMatchObject({
      ok: true,
      input: { travelDate: undefined },
    });
  });

  it.each([null, 'string', 42])('rejects a non-object body (%s)', (body) => {
    expect(parseBriefingInput(body).ok).toBe(false);
  });

  it('rejects missing or whitespace-only required fields', () => {
    expect(parseBriefingInput({ ...valid, raceName: '' }).ok).toBe(false);
    expect(parseBriefingInput({ ...valid, departureCity: '   ' }).ok).toBe(false);
    expect(parseBriefingInput({ ...valid, passportCountry: undefined }).ok).toBe(false);
  });

  it('rejects an unknown sport', () => {
    expect(parseBriefingInput({ ...valid, sport: 'swimming' }).ok).toBe(false);
  });

  it('rejects a malformed travel date', () => {
    expect(parseBriefingInput({ ...valid, travelDate: '来年5月' }).ok).toBe(false);
  });

  it.each(['2027-99-99', '2027-02-30', '2027-13-01', '2027-02-29'])('rejects a day that does not exist (%s)', (travelDate) => {
    const result = parseBriefingInput({ ...valid, travelDate }, NOW);
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining('正しい日付') });
  });

  it('rejects a past day, but nobody’s today', () => {
    const at = (travelDate: string, now: string) => parseBriefingInput({ ...valid, travelDate }, new Date(now)).ok;
    expect(at('2020-01-01', '2026-12-18T03:00:00Z')).toBe(false);
    expect(at('2026-12-16', '2026-12-18T03:00:00Z')).toBe(false);
    expect(at('2026-12-18', '2026-12-18T03:00:00Z')).toBe(true);
    // 09:00 in Japan on the 18th is still the 17th in Honolulu.
    expect(at('2026-12-17', '2026-12-18T00:00:00Z')).toBe(true);
  });
});
