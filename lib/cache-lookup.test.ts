import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Briefing } from './types';

const redis = { get: vi.fn(), set: vi.fn(), ping: vi.fn() };
vi.mock('./redis', () => ({ getRedis: () => redis }));

const { cacheGetById, cacheLookupById, cacheSetById, withTravelDate } = await import('./cache');
const ID = '0123456789abcdef';

const input = {
  raceName: 'Berlin Marathon',
  departureCountry: '日本',
  departureCity: '東京',
  sport: 'marathon' as const,
  passportCountry: '日本',
};
const plan = (travelDate?: string) => ({ raceName: 'Berlin Marathon', input: { ...input, travelDate } }) as Briefing;

describe('travel dates stay with the person who typed them', () => {
  beforeEach(() => vi.resetAllMocks());

  it('are not stored', async () => {
    await cacheSetById(ID, plan('2027-09-20'));
    expect(redis.set).toHaveBeenCalledOnce();
    expect(JSON.stringify(redis.set.mock.calls)).not.toContain('2027-09-20');
  });

  it('are removed from plans stored earlier', async () => {
    redis.get.mockResolvedValue(plan('2027-09-20'));
    expect((await cacheGetById(ID))!.input).toEqual({ ...input, travelDate: undefined });
  });

  it('are put back for that person only, also when it is none', () => {
    expect(withTravelDate(plan(), { ...input, travelDate: '2027-09-22' }).input!.travelDate).toBe('2027-09-22');
    expect(withTravelDate(plan('2027-09-20'), input).input!.travelDate).toBeUndefined();
  });
});

describe('cacheLookupById (Upstash backend)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('finds a stored plan', async () => {
    redis.get.mockResolvedValue({ raceName: 'Berlin' });
    await expect(cacheLookupById(ID)).resolves.toEqual({
      status: 'found',
      briefing: { raceName: 'Berlin' },
    });
    expect(redis.get).toHaveBeenCalledWith(`briefing:${ID}`);
  });

  it('reports a plan that is not there as missing', async () => {
    redis.get.mockResolvedValue(null);
    await expect(cacheLookupById(ID)).resolves.toEqual({ status: 'missing' });
  });

  it('reports an unreachable store as unavailable, not missing', async () => {
    redis.get.mockRejectedValue(new TypeError('fetch failed'));
    await expect(cacheLookupById(ID)).resolves.toEqual({ status: 'unavailable' });
    expect(console.error).toHaveBeenCalledWith('cache read failed:', expect.any(TypeError));
  });

  it('cacheGetById still treats an unreachable store as a miss', async () => {
    redis.get.mockRejectedValue(new TypeError('fetch failed'));
    await expect(cacheGetById(ID)).resolves.toBeNull();
  });

  it('never asks the store about an invalid id', async () => {
    await expect(cacheLookupById('../../package')).resolves.toEqual({ status: 'missing' });
    expect(redis.get).not.toHaveBeenCalled();
  });
});
