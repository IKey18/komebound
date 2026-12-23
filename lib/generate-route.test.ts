import Anthropic from '@anthropic-ai/sdk';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Briefing, BriefingInput } from './types';
import type { CacheLookup } from './cache';

/** POST /api/generate with the real limits, an in-memory store and no model. */

const plans = new Map<string, { id: string; briefing: Briefing }>();
let storeDown = false;
vi.mock('./cache', async (original) => {
  const real = await original<typeof import('./cache')>();
  return {
    ...real,
    cacheLookupByConditions: vi.fn(async (input: BriefingInput, raceData?: string): Promise<CacheLookup> => {
      if (storeDown) return { status: 'unavailable' };
      const plan = plans.get(real.conditionsKey(input, raceData));
      return plan ? { status: 'found', ...plan } : { status: 'missing' };
    }),
    cacheSave: vi.fn(async (input: BriefingInput, briefing: Briefing, raceData?: string) => {
      const id = String(plans.size).padStart(32, '0');
      plans.set(real.conditionsKey(input, raceData), { id, briefing });
      return id;
    }),
  };
});
vi.mock('./redis', () => ({ getRedis: () => null }));
const limitGeneration = vi.fn();
vi.mock('./rate-limit', () => ({ limitGeneration, clientIdentifier: () => 'address' }));
const generateBriefing = vi.fn();
vi.mock('./claude', async (original) => ({ ...(await original<object>()), generateBriefing }));

const { emptyUsage } = await import('./generation-cost');
const usage = { ...emptyUsage(), turns: 1, searches: 5, usd: 0.06 };
let POST: typeof import('../app/api/generate/route').POST;

const body = (change: Partial<BriefingInput> = {}) => ({
  raceName: 'IRONMAN Vietnam',
  departureCountry: '日本',
  departureCity: '東京',
  sport: 'triathlon',
  passportCountry: '日本',
  ...change,
});
const post = (change?: Partial<BriefingInput>) =>
  POST(new NextRequest('http://localhost/api/generate', { method: 'POST', body: JSON.stringify(body(change)) }));
const events = async (res: Response) =>
  (await res.text()).trim().split('\n').map((line) => JSON.parse(line)).filter((e) => e.type !== 'ping');

/** A generation that ends when the test says so. */
function heldGeneration() {
  let end!: { resolve: () => void; reject: (error: unknown) => void };
  generateBriefing.mockImplementationOnce((input, { onUsage }) => {
    const result = new Promise<void>((resolve, reject) => (end = { resolve, reject }));
    return result.then(() => ({ raceName: input.raceName, sections: {}, input })).finally(() => onUsage(usage));
  });
  return { resolve: () => end.resolve(), reject: (error: unknown) => end.reject(error) };
}

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date('2026-12-18T10:00:00Z') });
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  plans.clear();
  storeDown = false;
  limitGeneration.mockReset().mockResolvedValue({ allowed: true });
  generateBriefing.mockReset().mockImplementation(async (input, { onUsage }) => {
    onUsage(usage);
    return { raceName: input.raceName, sections: {}, input };
  });
  vi.resetModules(); // a new in-memory budget for every test
  ({ POST } = await import('../app/api/generate/route'));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('POST /api/generate', () => {
  it('makes a plan once and then gives it out for nothing', async () => {
    const [done] = await events(await post({ travelDate: '2027-05-05' }));
    expect(done).toMatchObject({ type: 'done', briefing: { input: { travelDate: '2027-05-05' } } });

    const again = await (await post()).json();
    expect(again).toMatchObject({ status: 'success', id: done.id, fromCache: true });
    expect(again.briefing.input.travelDate).toBeUndefined();
    expect(generateBriefing).toHaveBeenCalledTimes(1);
  });

  it('writes the plan from the directory record and stores it under that record', async () => {
    const { conditionsKey, planDataVersion } = await import('./cache');
    await events(await post());
    const { race, travel } = generateBriefing.mock.calls[0][1];
    expect(travel).toMatchObject({ country: 'Vietnam', passport: '日本' });
    expect(race).toMatchObject({ id: 'ironman-vietnam', edition: { year: 2027 } });
    expect([...plans.keys()]).toEqual([conditionsKey(body() as BriefingInput, planDataVersion(race, travel))]);

    await events(await post({ raceName: 'IRONMAN Kathmandu Nepal', raceCountry: 'unknown' }));
    expect(generateBriefing.mock.calls[1][1]).toMatchObject({ race: null, travel: null });

    // The rules for another passport are other rules, so it is another plan.
    await events(await post({ passportCountry: 'アメリカ' }));
    expect(generateBriefing.mock.calls[2][1].travel).toMatchObject({ passport: 'アメリカ' });
    expect(plans.size).toBe(3);
  });

  it('asks for the country of an unlisted race, and uses its danger level and travel facts', async () => {
    const missing = await post({ raceName: 'Desert Night Run' });
    expect(missing.status).toBe(400);
    expect((await missing.json()).error).toContain('開催国');
    // Nothing in the name gives it away.
    expect((await post({ raceName: 'Desert Night Run', raceCountry: 'Jordan' })).status).toBe(403);
    expect(generateBriefing).not.toHaveBeenCalled();

    await events(await post({ raceName: 'Desert Night Run', raceCountry: 'Vietnam' }));
    expect(generateBriefing.mock.calls[0][1].travel).toMatchObject({ country: 'Vietnam' });
    // Another country is another plan.
    await events(await post({ raceName: 'Desert Night Run', raceCountry: 'Thailand' }));
    expect(plans.size).toBe(2);
  });

  it('makes and hands out no plan for a race in an area of danger level 2', async () => {
    for (const raceName of ['Dubai Marathon', 'ドバイマラソン', 'Dubai Marathon 2027 10km', 'Ras Al Khaimah Half Marathon', 'Berlin Marathon Dubai']) {
      const res = await post({ raceName, raceCountry: 'unknown' });
      expect(res.status, raceName).toBe(403);
      expect((await res.json()).error).toContain('不要不急の渡航は止めてください');
    }
    expect(generateBriefing).not.toHaveBeenCalled();
    expect(limitGeneration).not.toHaveBeenCalled();
  });

  it('passes the time limit on', async () => {
    vi.stubEnv('GENERATION_TIMEOUT_SECONDS', '90');
    await events(await post());
    expect(generateBriefing.mock.calls[0][1].timeoutMs).toBe(90_000);
  });

  it('T-24: the same new conditions at the same moment are paid for once, and both get the plan', async () => {
    const generation = heldGeneration();
    const first = await post();
    const second = await post({ travelDate: '2027-05-05' });
    expect(generateBriefing).toHaveBeenCalledTimes(1);

    generation.resolve();
    await vi.advanceTimersByTimeAsync(4_000);
    const [a] = await events(first);
    const [b] = await events(second);
    expect(b).toMatchObject({ type: 'done', id: a.id, briefing: { input: { travelDate: '2027-05-05' } } });
    expect(a.briefing.input.travelDate).toBeUndefined();
    expect(generateBriefing).toHaveBeenCalledTimes(1);
    expect(limitGeneration).toHaveBeenCalledTimes(1); // waiting costs nothing
  });

  it('tells the one who waits when the other generation failed, without starting a new one', async () => {
    const generation = heldGeneration();
    const first = await post();
    const second = await post();
    generation.reject(new Error('boom'));
    await vi.advanceTimersByTimeAsync(4_000);
    expect((await events(first))[0].type).toBe('error');
    expect((await events(second))[0]).toMatchObject({ type: 'error', error: expect.stringContaining('もう一度') });
    expect(generateBriefing).toHaveBeenCalledTimes(1);
  });

  it('T-25: stops at the daily limit, says when it goes on, and still gives out finished plans', async () => {
    vi.stubEnv('GENERATION_DAILY_LIMIT', '2');
    await events(await post({ departureCity: '東京' }));
    await events(await post({ departureCity: '大阪' }));
    const refused = await post({ departureCity: '福岡' });
    expect(refused.status).toBe(503);
    expect(refused.headers.get('Retry-After')).toBe(String(5 * 60 * 60));
    expect((await refused.json()).error).toMatch(/本日のプラン作成は上限.*明日0時/);
    expect(generateBriefing).toHaveBeenCalledTimes(2);
    expect((await post({ departureCity: '大阪' })).status).toBe(200);
  });

  it.each([
    ['GENERATION_MONTHLY_LIMIT', '0', '今月'],
    ['GENERATION_DAILY_LIMIT', '0', '本日'],
  ])('%s=%s stops new plans', async (name, value, text) => {
    vi.stubEnv(name, value);
    expect((await (await post()).json()).error).toContain(text);
    expect(generateBriefing).not.toHaveBeenCalled();
  });

  it('limits how many run at the same moment', async () => {
    vi.stubEnv('GENERATION_MAX_CONCURRENT', '1');
    const generation = heldGeneration();
    const first = await post();
    const busy = await post({ departureCity: '大阪' });
    expect(busy.status).toBe(503);
    expect((await busy.json()).error).toContain('混み合っています');
    generation.resolve();
    await events(first);
    expect((await events(await post({ departureCity: '大阪' })))[0].type).toBe('done');
  });

  it('limits one address', async () => {
    limitGeneration.mockResolvedValue({ allowed: false, retryAfterSeconds: 1200 });
    const res = await post();
    expect(res.status).toBe(429);
    expect((await res.json()).error).toContain('約20分後');
    expect(generateBriefing).not.toHaveBeenCalled();
  });

  it.each([
    ['the plan store', () => (storeDown = true)],
    ['the address limit', () => limitGeneration.mockRejectedValue(new Error('timeout'))],
    ['the shared budget on Vercel', () => vi.stubEnv('VERCEL', '1')],
  ])('spends nothing when %s is not available', async (_, breakIt) => {
    breakIt();
    const res = await post();
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain('保存先に接続できない');
    expect(generateBriefing).not.toHaveBeenCalled();
  });

  it('gives the booking back when the provider refused the request', async () => {
    vi.stubEnv('GENERATION_DAILY_LIMIT', '1');
    generateBriefing.mockImplementationOnce(async (_input, { onUsage }) => {
      onUsage(emptyUsage());
      throw new Anthropic.InternalServerError(529, undefined, 'Overloaded', new Headers());
    });
    expect((await events(await post()))[0]).toMatchObject({ type: 'error', status: 503 });
    expect((await events(await post()))[0].type).toBe('done');
  });

  it('logs the cost and nothing about the person', async () => {
    await events(await post({ raceName: '秘密の大会', raceCountry: 'unknown' }));
    const line = vi.mocked(console.info).mock.calls.flat().join(' ');
    expect(JSON.parse(line)).toMatchObject({ event: 'generation', ok: true, searches: 5, usd: 0.06 });
    expect(line).not.toMatch(/秘密|東京|日本|address/);
  });
});
