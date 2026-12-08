import { describe, it, expect, vi, beforeEach } from 'vitest';

const redis = { get: vi.fn(), set: vi.fn(), ping: vi.fn() };
vi.mock('./redis', () => ({ getRedis: () => redis }));

const { cacheGetById, cacheLookupById } = await import('./cache');
const ID = '0123456789abcdef';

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
