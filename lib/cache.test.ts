import { createHash } from 'node:crypto';
import { describe, it, expect } from 'vitest';
import { cacheGetById, isValidBriefingId, makeKey } from './cache';
import type { BriefingInput } from './types';

const baseInput: BriefingInput = {
  raceName: 'IRONMAN Texas',
  departureCountry: '日本',
  departureCity: '東京',
  sport: 'triathlon',
  passportCountry: '日本',
};

describe('cache.makeKey', () => {
  it('returns a 16-character hex string', () => {
    const key = makeKey(baseInput);
    expect(key).toMatch(/^[a-f0-9]{16}$/);
  });

  it('produces the same key for identical inputs', () => {
    expect(makeKey(baseInput)).toBe(makeKey(baseInput));
  });

  it('produces different keys for different races', () => {
    const other = { ...baseInput, raceName: 'Boston Marathon' };
    expect(makeKey(baseInput)).not.toBe(makeKey(other));
  });

  it('normalizes whitespace in race name', () => {
    const noisy = { ...baseInput, raceName: '  IRONMAN   Texas  ' };
    expect(makeKey(noisy)).toBe(makeKey(baseInput));
  });

  it('is case-insensitive for race name and city', () => {
    const upper = { ...baseInput, raceName: 'IRONMAN TEXAS', departureCity: 'TOKYO' };
    const lower = { ...baseInput, raceName: 'ironman texas', departureCity: 'tokyo' };
    expect(makeKey(upper)).toBe(makeKey(lower));
  });

  it('treats different passport countries as different keys', () => {
    const other = { ...baseInput, passportCountry: 'アメリカ' };
    expect(makeKey(baseInput)).not.toBe(makeKey(other));
  });

  it('ignores travelDate, which the plan never contains', () => {
    const withDate = { ...baseInput, travelDate: '2027-05-09' };
    expect(makeKey(baseInput)).toBe(makeKey(withDate));
  });

  it('does not reuse the keys of plans made before December 2026', () => {
    // How version 1 made the key of the same request.
    const v1 = {
      raceName: 'ironman texas',
      departureCountry: '日本',
      departureCity: '東京',
      sport: 'triathlon',
      passportCountry: '日本',
    };
    expect(makeKey(baseInput)).not.toBe(createHash('sha256').update(JSON.stringify(v1)).digest('hex').slice(0, 16));
  });

  it('emits IDs that pass isValidBriefingId', () => {
    expect(isValidBriefingId(makeKey(baseInput))).toBe(true);
  });
});

describe('cache ID validation', () => {
  it.each(['../../package', '..%2F..%2Fpackage', 'ABCDEF0123456789', 'abc', 'a'.repeat(17), ''])(
    'rejects %s',
    (id) => {
      expect(isValidBriefingId(id)).toBe(false);
    },
  );

  it('never reads storage for an invalid ID', async () => {
    await expect(cacheGetById('../../package')).resolves.toBeNull();
  });
});
