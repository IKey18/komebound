import { randomUUID } from 'crypto';
import type { Redis } from '@upstash/redis';
import { todayInJapan } from './day';
import { GenerationUsage } from './generation-cost';
import { GenerationLimits } from './generation-limits';
import { getRedis } from './redis';

/**
 * Keeps the number of paid generations within the limits, for the whole app and not per server:
 * - the same conditions are generated once, however many people ask at the same moment
 * - daily and monthly totals, and how many run at once
 * - a record of what was spent, per day and per month
 *
 * Counts go up before the money is spent and are checked afterwards, so a limit is never passed
 * by requests that arrive together. Every function rejects when the store cannot be reached;
 * the caller must then not generate.
 */

export interface BudgetStore {
  /** Takes `key` if nobody holds it. It frees itself after `ttlMs`. */
  claim(key: string, ttlMs: number): Promise<boolean>;
  isClaimed(key: string): Promise<boolean>;
  unclaim(key: string): Promise<void>;
  /** Adds the fields to the record of every period; returns the new first field of each. */
  tally(periods: string[], fields: Record<string, number>): Promise<number[]>;
  /** Enters `token` until `until`; returns how many entered earlier and are still there. */
  enter(token: string, now: number, until: number): Promise<number>;
  leave(token: string): Promise<void>;
}

/* ---------- Stores ---------- */

const PREFIX = 'komebound:generation:';
const RECORD_TTL_SECONDS = 400 * 24 * 60 * 60;

export function redisStore(redis: Redis): BudgetStore {
  const active = `${PREFIX}active`;
  return {
    claim: async (key, ttlMs) => (await redis.set(PREFIX + key, 1, { nx: true, px: ttlMs })) === 'OK',
    isClaimed: async (key) => (await redis.exists(PREFIX + key)) === 1,
    unclaim: async (key) => {
      await redis.del(PREFIX + key);
    },
    async tally(periods, fields) {
      const entries = Object.entries(fields);
      const tx = redis.multi();
      for (const period of periods) {
        for (const [field, by] of entries) tx.hincrby(`${PREFIX}usage:${period}`, field, by);
        tx.expire(`${PREFIX}usage:${period}`, RECORD_TTL_SECONDS);
      }
      const replies = await tx.exec<number[]>();
      return periods.map((_, i) => replies[i * (entries.length + 1)]);
    },
    async enter(token, now, until) {
      const tx = redis.multi();
      tx.zremrangebyscore(active, 0, now);
      tx.zadd(active, { score: until, member: token });
      tx.zrank(active, token);
      return (await tx.exec<[number, number, number]>())[2];
    },
    leave: async (token) => {
      await redis.zrem(active, token);
    },
  };
}

/** For local development and tests: the same rules, counted in this process only. */
export function memoryStore(clock: () => number = Date.now): BudgetStore {
  const claims = new Map<string, number>();
  const records = new Map<string, number>();
  const active = new Map<string, number>();
  const held = (key: string) => (claims.get(key) ?? 0) > clock();
  return {
    async claim(key, ttlMs) {
      if (held(key)) return false;
      claims.set(key, clock() + ttlMs);
      return true;
    },
    isClaimed: async (key) => held(key),
    async unclaim(key) {
      claims.delete(key);
    },
    async tally(periods, fields) {
      return periods.map((period) => {
        const totals = Object.entries(fields).map(([field, by]) => {
          const total = (records.get(`${period} ${field}`) ?? 0) + by;
          records.set(`${period} ${field}`, total);
          return total;
        });
        return totals[0];
      });
    },
    async enter(token, now, until) {
      for (const [other, end] of active) if (end <= now) active.delete(other);
      const ahead = active.size;
      active.set(token, until);
      return ahead;
    },
    async leave(token) {
      active.delete(token);
    },
  };
}

let store: BudgetStore | undefined;

/**
 * The shared store. On Vercel there are many servers, so counting in one process would limit
 * nothing: without Redis there is no store there, and no new plan.
 */
export function budgetStore(): BudgetStore {
  if (!store) {
    const redis = getRedis();
    if (!redis && process.env.VERCEL) {
      throw new Error('UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are not set, so spending cannot be limited');
    }
    store = redis ? redisStore(redis) : memoryStore();
  }
  return store;
}

/* ---------- Rules ---------- */

const running = (conditions: string) => `running:${conditions}`;

/** Day and month in Japan, the app's users' calendar: 2026-12-18 and 2026-12. */
const periods = (now: Date) => [todayInJapan(now), todayInJapan(now).slice(0, 7)];

const startOfDay = (day: string) => Date.parse(`${day}T00:00:00+09:00`);

function secondsUntilNext(period: 'day' | 'month', now: Date): number {
  const today = todayInJapan(now);
  const [year, month] = today.split('-').map(Number);
  const next =
    period === 'day'
      ? startOfDay(today) + 24 * 60 * 60 * 1000
      : startOfDay(month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`);
  return Math.ceil((next - now.getTime()) / 1000);
}

export interface GenerationResult {
  ok: boolean;
  seconds: number;
  usage: GenerationUsage;
  /** The provider refused the request before any work, so nothing was spent. */
  free?: boolean;
}

export type Reservation =
  | { status: 'ok'; finish(result: GenerationResult): Promise<void> }
  /** Somebody is generating these very conditions. */
  | { status: 'running' }
  | { status: 'day' | 'month' | 'busy'; retryAfterSeconds: number };

export const isGenerating = (conditions: string, at: BudgetStore = budgetStore()): Promise<boolean> =>
  at.isClaimed(running(conditions));

/** Books one generation. Whoever gets `ok` must call `finish`, also when the generation fails. */
export async function reserveGeneration(
  conditions: string,
  limits: GenerationLimits,
  at: BudgetStore = budgetStore(),
  now: Date = new Date(),
): Promise<Reservation> {
  // Longer than a generation can take. If the server dies, the booking still ends.
  const lease = (limits.timeoutSeconds + 60) * 1000;
  if (!(await at.claim(running(conditions), lease))) return { status: 'running' };

  const token = randomUUID();
  const release = () => Promise.all([at.leave(token), at.unclaim(running(conditions))]);

  // One after the other: requests refused for the day must not fill up the month meanwhile.
  const [day, month] = periods(now);
  const booked: string[] = [];
  const book = async (period: string, limit: number) => {
    booked.push(period);
    return (await at.tally([period], { started: 1 }))[0] <= limit;
  };
  let refusal: Reservation | undefined;
  if (!(await book(day, limits.perDay))) {
    refusal = { status: 'day', retryAfterSeconds: secondsUntilNext('day', now) };
  } else if (!(await book(month, limits.perMonth))) {
    refusal = { status: 'month', retryAfterSeconds: secondsUntilNext('month', now) };
  } else if ((await at.enter(token, now.getTime(), now.getTime() + lease)) >= limits.concurrent) {
    refusal = { status: 'busy', retryAfterSeconds: 60 };
  }
  if (refusal) {
    await Promise.all([at.tally(booked, { started: -1 }), release()]);
    return refusal;
  }

  return {
    status: 'ok',
    async finish({ ok, seconds, usage, free }) {
      await Promise.all([
        release(),
        at.tally(periods(now), {
          [ok ? 'completed' : 'failed']: 1,
          seconds: Math.round(seconds),
          searches: usage.searches,
          inputTokens: usage.inputTokens + usage.cacheWriteTokens + usage.cacheReadTokens,
          outputTokens: usage.outputTokens,
          microUsd: Math.round(usage.usd * 1e6),
          ...(free && { started: -1 }),
        }),
      ]);
    },
  };
}

/** A plan given out again for nothing. `cacheHits / (cacheHits + started)` is the reuse rate. */
export async function recordReuse(at: BudgetStore = budgetStore(), now: Date = new Date()): Promise<void> {
  await at.tally(periods(now), { cacheHits: 1 });
}
