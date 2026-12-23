import { describe, it, expect } from 'vitest';
import { cacheLookupById, conditionsKey, isValidBriefingId, planDataVersion } from './cache';
import { findRaceContext } from './race-data/context';
import type { BriefingInput } from './types';

const baseInput: BriefingInput = {
  raceName: 'IRONMAN Texas',
  departureCountry: '日本',
  departureCity: '東京',
  sport: 'triathlon',
  passportCountry: '日本',
};

describe('conditionsKey', () => {
  it('is not an ID a plan can be opened with', () => {
    expect(conditionsKey(baseInput)).toMatch(/^[a-f0-9]{64}$/);
    expect(isValidBriefingId(conditionsKey(baseInput))).toBe(false);
  });

  it('produces the same key for identical inputs', () => {
    expect(conditionsKey(baseInput)).toBe(conditionsKey(baseInput));
  });

  it('produces different keys for different races', () => {
    const other = { ...baseInput, raceName: 'Boston Marathon' };
    expect(conditionsKey(baseInput)).not.toBe(conditionsKey(other));
  });

  it('normalizes whitespace in race name', () => {
    const noisy = { ...baseInput, raceName: '  IRONMAN   Texas  ' };
    expect(conditionsKey(noisy)).toBe(conditionsKey(baseInput));
  });

  it('is case-insensitive for race name and city', () => {
    const upper = { ...baseInput, raceName: 'IRONMAN TEXAS', departureCity: 'TOKYO' };
    const lower = { ...baseInput, raceName: 'ironman texas', departureCity: 'tokyo' };
    expect(conditionsKey(upper)).toBe(conditionsKey(lower));
  });

  it('treats different passport countries as different keys', () => {
    const other = { ...baseInput, passportCountry: 'アメリカ' };
    expect(conditionsKey(baseInput)).not.toBe(conditionsKey(other));
  });

  it('ignores travelDate, which the plan never contains', () => {
    const withDate = { ...baseInput, travelDate: '2027-05-09' };
    expect(conditionsKey(baseInput)).toBe(conditionsKey(withDate));
  });

  it.each<[keyof BriefingInput, string]>([
    ['raceName', 'IRONMAN Wales'],
    ['departureCountry', '韓国'],
    ['departureCity', '大阪'],
    ['sport', 'marathon'],
    ['passportCountry', 'インド'],
  ])('changes with %s, which the text depends on', (field, value) => {
    expect(conditionsKey({ ...baseInput, [field]: value })).not.toBe(conditionsKey(baseInput));
  });

  it('changes with the directory record the plan is written from', async () => {
    const now = new Date('2026-12-21T03:00:00Z');
    const race = await findRaceContext('IRONMAN Texas', now);
    const version = planDataVersion(race);
    expect(version).toMatch(/^[0-9a-f]{16}$/);
    expect(planDataVersion(await findRaceContext('IRONMAN Texas', now))).toBe(version);
    expect(conditionsKey(baseInput, version)).not.toBe(conditionsKey(baseInput));

    // A fact that grows old, or a new date in the file, is a new record: the old plan is not reused.
    const changed = { ...race!, items: race!.items.map((i) => ({ ...i, trust: 'verify' as const })) };
    expect(planDataVersion(changed)).not.toBe(version);
    expect(planDataVersion(undefined)).toBeUndefined();
  });
});

describe('cache ID validation', () => {
  it.each(['../../package', '..%2F..%2Fpackage', 'ABCDEF0123456789', 'abc', 'a'.repeat(17), 'a'.repeat(33), 'a'.repeat(64), ''])(
    'rejects %s',
    (id) => {
      expect(isValidBriefingId(id)).toBe(false);
    },
  );

  it('accepts the random IDs and, until they expire, the older ones', () => {
    expect(isValidBriefingId('0123456789abcdef0123456789abcdef')).toBe(true);
    expect(isValidBriefingId('0123456789abcdef')).toBe(true);
  });

  it('never reads storage for an invalid ID', async () => {
    await expect(cacheLookupById('../../package')).resolves.toEqual({ status: 'missing' });
  });
});
