import { describe, it, expect } from 'vitest';
import { parseBriefingInput, sanitizeField } from './briefing-input';

const valid = {
  raceName: 'IRONMAN Texas',
  departureCountry: '日本',
  departureCity: '東京',
  sport: 'triathlon',
  passportCountry: '日本',
};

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
    expect(parseBriefingInput({ ...valid, travelDate: '2027-05-09' })).toMatchObject({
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
});
