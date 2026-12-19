import { beforeEach, describe, expect, it } from 'vitest';
import { BudgetStore, isGenerating, memoryStore, recordReuse, reserveGeneration } from './generation-budget';
import { emptyUsage } from './generation-cost';
import { GenerationLimits } from './generation-limits';

const LIMITS: GenerationLimits = { perDay: 3, perMonth: 5, concurrent: 10, perAddressPerHour: 5, timeoutSeconds: 240 };
const usage = { ...emptyUsage(), turns: 1, searches: 5, outputTokens: 12_000, usd: 0.0623 };
const done = { ok: true, seconds: 55.4, usage };

let now: Date;
let store: BudgetStore;
let name = 0;
beforeEach(() => {
  now = new Date('2026-12-18T10:00:00Z'); // 19:00 in Japan
  store = memoryStore(() => now.getTime());
});

const reserve = (conditions = `plan ${name++}`, limits: Partial<GenerationLimits> = {}) =>
  reserveGeneration(conditions, { ...LIMITS, ...limits }, store, now);
/** Books and finishes one, the way the route does. */
async function generate(conditions?: string, limits?: Partial<GenerationLimits>) {
  const booking = await reserve(conditions, limits);
  if (booking.status === 'ok') await booking.finish(done);
  return booking.status;
}
const record = async (period: string, field: string) => (await store.tally([period], { [field]: 0 }))[0];

describe('the same conditions at the same moment', () => {
  it('are generated once', async () => {
    const [a, b, c] = await Promise.all([reserve('vietnam'), reserve('vietnam'), reserve('vietnam')]);
    expect([a, b, c].map((r) => r.status).sort()).toEqual(['ok', 'running', 'running']);
    expect(await record('2026-12-18', 'started')).toBe(1);
  });

  it('can be generated again when the first one is over', async () => {
    const booking = await reserve('vietnam');
    expect(await isGenerating('vietnam', store)).toBe(true);
    if (booking.status === 'ok') await booking.finish({ ...done, ok: false });
    expect(await isGenerating('vietnam', store)).toBe(false);
    expect(await generate('vietnam')).toBe('ok');
  });

  it('do not stay locked when the server died half-way', async () => {
    await reserve('vietnam');
    now = new Date(now.getTime() + 299_000);
    expect((await reserve('vietnam')).status).toBe('running');
    now = new Date(now.getTime() + 2_000);
    expect((await reserve('vietnam')).status).toBe('ok');
  });
});

describe('totals for the whole app', () => {
  it('stop at the daily limit, also when everybody asks at once', async () => {
    const all = await Promise.all(Array.from({ length: 20 }, () => reserve()));
    expect(all.filter((r) => r.status === 'ok')).toHaveLength(3);
    expect(all.at(-1)).toEqual({ status: 'day', retryAfterSeconds: 5 * 60 * 60 }); // midnight in Japan
    expect(await record('2026-12-18', 'started')).toBe(3);
  });

  it('start again on the next day in Japan, not in UTC', async () => {
    for (let i = 0; i < 3; i++) await generate();
    now = new Date('2026-12-18T14:59:00Z');
    expect(await generate()).toBe('day');
    now = new Date('2026-12-18T15:00:00Z');
    expect(await generate()).toBe('ok');
  });

  it('stop at the monthly limit until the first of the next month', async () => {
    for (const day of [18, 19]) {
      now = new Date(`2026-12-${day}T10:00:00Z`);
      for (let i = 0; i < 3; i++) await generate();
    }
    const refused = await reserve();
    expect(refused.status).toBe('month');
    now = new Date(now.getTime() + (refused as { retryAfterSeconds: number }).retryAfterSeconds * 1000);
    expect(now.toISOString()).toBe('2026-12-31T15:00:00.000Z');
    expect(await generate()).toBe('ok');
  });

  it('can be set to nothing', async () => {
    expect(await generate('a', { perDay: 0 })).toBe('day');
    expect(await generate('a', { perMonth: 0 })).toBe('month');
  });

  it('a refusal neither counts nor locks', async () => {
    expect(await generate('vietnam', { perDay: 0 })).toBe('day');
    expect(await isGenerating('vietnam', store)).toBe(false);
    expect(await record('2026-12-18', 'started')).toBe(0);
  });
});

describe('generations at the same moment', () => {
  it('are limited, and a finished one makes room', async () => {
    const limits = { concurrent: 2 };
    const first = await reserve('a', limits);
    await reserve('b', limits);
    expect(await reserve('c', limits)).toEqual({ status: 'busy', retryAfterSeconds: 60 });
    if (first.status === 'ok') await first.finish(done);
    expect((await reserve('c', limits)).status).toBe('ok');
  });
});

describe('the record of what was spent', () => {
  it('adds up per day and per month', async () => {
    await generate();
    await generate();
    await recordReuse(store, now);
    for (const period of ['2026-12-18', '2026-12']) {
      expect(await record(period, 'completed')).toBe(2);
      expect(await record(period, 'searches')).toBe(10);
      expect(await record(period, 'microUsd')).toBe(124_600);
      expect(await record(period, 'cacheHits')).toBe(1);
    }
  });

  it('keeps the booking of a failed generation, unless it was refused unpaid', async () => {
    for (const free of [false, true]) {
      const booking = await reserve();
      if (booking.status === 'ok') await booking.finish({ ok: false, seconds: 1, usage: emptyUsage(), free });
    }
    expect(await record('2026-12-18', 'failed')).toBe(2);
    expect(await record('2026-12-18', 'started')).toBe(1);
  });

  it('goes to the day it was started on', async () => {
    now = new Date('2026-12-18T14:59:30Z');
    const booking = await reserve();
    now = new Date('2026-12-18T15:00:30Z');
    if (booking.status === 'ok') await booking.finish(done);
    expect(await record('2026-12-18', 'completed')).toBe(1);
    expect(await record('2026-12-19', 'completed')).toBe(0);
  });
});
