import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { BriefingInput, Briefing } from './types';
import { getRedis } from './redis';

const TTL_SECONDS = 30 * 24 * 60 * 60; // race info changes on the scale of months

interface StorageBackend {
  name: 'upstash' | 'filesystem';
  /** Resolves null for a miss; rejects when the store cannot be reached. */
  get(key: string): Promise<Briefing | null>;
  set(key: string, value: Briefing): Promise<void>;
}

function upstashBackend(): StorageBackend | null {
  const redis = getRedis();
  if (!redis) return null;
  return {
    name: 'upstash',
    async get(key) {
      return (await redis.get<Briefing>(`briefing:${key}`)) ?? null;
    },
    async set(key, value) {
      try {
        await redis.set(`briefing:${key}`, value, { ex: TTL_SECONDS });
      } catch (error) {
        // A failed cache write must not fail the request, but it must be visible in the logs.
        console.error('cache write failed:', error);
      }
    },
  };
}

// Local dev persists across restarts; on Vercel only /tmp is writable (per-instance, ephemeral).
const CACHE_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'komebound', 'briefings')
  : path.join(process.cwd(), '.cache', 'briefings');

const filesystemBackend: StorageBackend = {
  name: 'filesystem',
  async get(key) {
    try {
      const file = path.join(CACHE_DIR, `${key}.json`);
      const stat = await fs.stat(file);
      if (Date.now() - stat.mtimeMs > TTL_SECONDS * 1000) return null;
      return JSON.parse(await fs.readFile(file, 'utf-8')) as Briefing;
    } catch {
      return null;
    }
  },
  async set(key, value) {
    try {
      await fs.mkdir(CACHE_DIR, { recursive: true });
      await fs.writeFile(path.join(CACHE_DIR, `${key}.json`), JSON.stringify(value), 'utf-8');
    } catch {
      // a failed cache write must not fail the request
    }
  },
};

let backend: StorageBackend | undefined;
function getBackend(): StorageBackend {
  backend ??= upstashBackend() ?? filesystemBackend;
  return backend;
}

/** IDs reach the filesystem backend as file names, so only accept the shape makeKey emits. */
export function isValidBriefingId(id: unknown): id is string {
  return typeof id === 'string' && /^[0-9a-f]{16}$/.test(id);
}

/**
 * Part of every key. Raise it when plans made earlier should not be handed out again, because
 * a rule or a prompt was wrong. Links to the old plans keep working until they expire.
 * 2 (2026-12): venue and checked dates in raceMeta, CO2 rules, no travel date in the text.
 */
const PLAN_VERSION = 2;

/**
 * The same conditions give the same plan, shared by everyone who asks. The travel date is not
 * one of them: it changes nothing in the text, and the plan never contains it.
 */
export function makeKey(input: BriefingInput): string {
  const norm = {
    version: PLAN_VERSION,
    raceName: input.raceName.toLowerCase().replace(/\s+/g, ' ').trim(),
    departureCountry: input.departureCountry.trim(),
    departureCity: input.departureCity.toLowerCase().trim(),
    sport: input.sport,
    passportCountry: input.passportCountry,
  };
  return createHash('sha256').update(JSON.stringify(norm)).digest('hex').slice(0, 16);
}

/** One person's travel date must not reach the others who open the same plan. */
function withoutTravelDate(briefing: Briefing): Briefing {
  if (!briefing.input?.travelDate) return briefing;
  return { ...briefing, input: { ...briefing.input, travelDate: undefined } };
}

/** The stored plan with the date its reader just typed, for the answer to that reader only. */
export function withTravelDate(briefing: Briefing, input: BriefingInput): Briefing {
  return { ...briefing, input: { ...(briefing.input ?? input), travelDate: input.travelDate } };
}

export type CacheLookup =
  | { status: 'found'; briefing: Briefing }
  | { status: 'missing' }
  | { status: 'unavailable' };

/**
 * Tells a plan that does not exist apart from a store that cannot be reached, so a shared
 * link can say "try again later" instead of "not found" while the store is down.
 */
export async function cacheLookupById(id: string): Promise<CacheLookup> {
  if (!isValidBriefingId(id)) return { status: 'missing' };
  try {
    const briefing = await getBackend().get(id);
    // Plans stored before 2026-12-18 still carry the first reader's date.
    return briefing ? { status: 'found', briefing: withoutTravelDate(briefing) } : { status: 'missing' };
  } catch (error) {
    // Say so in the logs: a silent miss looks like a working cache.
    console.error('cache read failed:', error);
    return { status: 'unavailable' };
  }
}

/** Reads fail soft: an unreachable store is treated as a miss. */
export async function cacheGetById(id: string): Promise<Briefing | null> {
  const lookup = await cacheLookupById(id);
  return lookup.status === 'found' ? lookup.briefing : null;
}

export async function cacheSetById(id: string, briefing: Briefing): Promise<void> {
  if (!isValidBriefingId(id)) return;
  await getBackend().set(id, withoutTravelDate(briefing));
}

export function activeBackendName(): StorageBackend['name'] {
  return getBackend().name;
}

/** Round-trips the shared store, so the health check reports reachability, not just config. */
export async function checkCacheReachable(): Promise<boolean> {
  const redis = getRedis();
  if (!redis) return true; // filesystem backend
  try {
    return (await redis.ping()) === 'PONG';
  } catch (error) {
    console.error('cache ping failed:', error);
    return false;
  }
}
