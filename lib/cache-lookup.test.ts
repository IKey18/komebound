import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Briefing } from './types';

const stored = new Map<string, unknown>();
const redis = { get: vi.fn(), set: vi.fn(), ping: vi.fn() };
vi.mock('./redis', () => ({ getRedis: () => redis }));

const { cacheLookupByConditions, cacheLookupById, cacheSave, conditionsKey, withTravelDate } = await import('./cache');
const ID = '0123456789abcdef';

const input = {
  raceName: 'Berlin Marathon',
  departureCountry: '日本',
  departureCity: '東京',
  sport: 'marathon' as const,
  passportCountry: '日本',
};
const plan = (travelDate?: string) => ({ raceName: 'Berlin Marathon', input: { ...input, travelDate } }) as Briefing;

beforeEach(() => {
  vi.resetAllMocks();
  stored.clear();
  redis.get.mockImplementation(async (key: string) => stored.get(key) ?? null);
  redis.set.mockImplementation(async (key: string, value: unknown) => void stored.set(key, value));
});

describe('travel dates stay with the person who typed them', () => {
  it('are not stored', async () => {
    await cacheSave(input, plan('2027-09-20'));
    expect(stored.size).toBe(2);
    expect(JSON.stringify([...stored])).not.toContain('2027-09-20');
  });

  it('are removed from plans stored earlier', async () => {
    redis.get.mockResolvedValue(plan('2027-09-20'));
    expect(await cacheLookupById(ID)).toMatchObject({ briefing: { input: { ...input, travelDate: undefined } } });
  });

  it('are put back for that person only, also when it is none', () => {
    expect(withTravelDate(plan(), { ...input, travelDate: '2027-09-22' }).input!.travelDate).toBe('2027-09-22');
    expect(withTravelDate(plan('2027-09-20'), input).input!.travelDate).toBeUndefined();
  });
});

describe('share IDs', () => {
  it('are random, and are found again through the conditions', async () => {
    const first = await cacheSave(input, plan());
    expect(first).toMatch(/^[0-9a-f]{32}$/);
    expect(conditionsKey(input)).not.toContain(first);
    expect(await cacheLookupByConditions(input)).toMatchObject({ status: 'found', id: first });

    // The same conditions again, after the first plan expired: a new address.
    expect(await cacheSave(input, plan())).not.toBe(first);
  });

  it('cannot be worked out: the old way of making one leads nowhere', async () => {
    await cacheSave(input, plan());
    expect(await cacheLookupById(conditionsKey(input).slice(0, 16))).toEqual({ status: 'missing' });
  });

  it('given out before the change still open their plan', async () => {
    stored.set(`briefing:${ID}`, plan());
    expect(await cacheLookupById(ID)).toMatchObject({ status: 'found', id: ID });
  });

  it('expire after 30 days, the plan and its entry alike', async () => {
    await cacheSave(input, plan());
    for (const call of redis.set.mock.calls) expect(call[2]).toEqual({ ex: 30 * 24 * 60 * 60 });
  });

  it('are asked for anew when the plan is gone but its entry is not', async () => {
    const id = await cacheSave(input, plan());
    stored.delete(`briefing:${id}`);
    expect(await cacheLookupByConditions(input)).toEqual({ status: 'missing' });
  });
});

describe('a store that cannot be reached', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    redis.get.mockRejectedValue(new Error('getaddrinfo ENOTFOUND'));
  });

  it('is not the same as a plan that does not exist', async () => {
    expect(await cacheLookupById(ID)).toEqual({ status: 'unavailable' });
    expect(await cacheLookupByConditions(input)).toEqual({ status: 'unavailable' });
    expect(console.error).toHaveBeenCalled();
  });

  it('is not asked about IDs that cannot exist', async () => {
    expect(await cacheLookupById('../../package')).toEqual({ status: 'missing' });
    expect(redis.get).not.toHaveBeenCalled();
  });
});
