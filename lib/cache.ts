import { createHash, randomBytes } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import type { RaceContext } from './race-data/context';
import type { TravelRecord } from './travel-data/context';
import { BriefingInput, Briefing } from './types';
import { getRedis } from './redis';

/**
 * Stored plans. Two things are kept apart:
 * - `briefing:<id>`: the plan itself. The ID is the share link's secret: random, and not
 *   something that can be worked out from the conditions.
 * - `conditions:<hash>`: which plan answers these conditions, so the same question is not paid
 *   for twice. Only the server sees this hash.
 * Both are deleted by the store after 30 days. There is no list of plans anywhere.
 */

const TTL_SECONDS = 30 * 24 * 60 * 60; // race info changes on the scale of months

interface StorageBackend {
  name: 'upstash' | 'filesystem';
  /** Resolves null for a miss; rejects when the store cannot be reached. */
  get(key: string): Promise<unknown>;
  set(key: string, value: object): Promise<void>;
}

function upstashBackend(): StorageBackend | null {
  const redis = getRedis();
  if (!redis) return null;
  return {
    name: 'upstash',
    get: (key) => redis.get(key),
    async set(key, value) {
      try {
        await redis.set(key, value, { ex: TTL_SECONDS });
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

/** briefing:0123… is 0123….json; conditions:0123… is conditions-0123….json */
const fileOf = (key: string) => path.join(CACHE_DIR, `${key.replace(/^briefing:/, '').replace(':', '-')}.json`);

const filesystemBackend: StorageBackend = {
  name: 'filesystem',
  async get(key) {
    try {
      const file = fileOf(key);
      const stat = await fs.stat(file);
      if (Date.now() - stat.mtimeMs > TTL_SECONDS * 1000) return null;
      return JSON.parse(await fs.readFile(file, 'utf-8'));
    } catch {
      return null;
    }
  },
  async set(key, value) {
    try {
      await fs.mkdir(CACHE_DIR, { recursive: true });
      await fs.writeFile(fileOf(key), JSON.stringify(value), 'utf-8');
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

/** 128 random bits: nobody can guess one, or try them all. */
const newBriefingId = (): string => randomBytes(16).toString('hex');

/**
 * IDs reach the filesystem backend as file names, so only accept the two shapes ever issued.
 * The 16-digit ones were made from the conditions until 2026-12-18. Links to them keep working
 * until the plans expire, 30 days later.
 */
export function isValidBriefingId(id: unknown): id is string {
  return typeof id === 'string' && /^(?:[0-9a-f]{32}|[0-9a-f]{16})$/.test(id);
}

/**
 * Part of every key. Raise it when plans made earlier should not be handed out again, because
 * a rule, the prompt or the model changed. Links to the old plans keep working until they expire.
 * 2 (2026-12): venue and checked dates in raceMeta, CO2 rules, no travel date in the text.
 * 3 (2026-12): the race directory's record is part of the prompt.
 * 4 (2026-12): the travel facts for the passport are part of the prompt and stored with the plan.
 */
export const PLAN_VERSION = 4;

/**
 * Which records a plan was written from: the race's and the country's. When one changes (a date
 * is announced, an entry rule changes, a fact grows old) the plans written from the old one are no
 * longer handed out. Undefined for a race the directory does not list.
 */
export function planDataVersion(race: RaceContext | undefined, travel?: TravelRecord): string | undefined {
  if (!race && !travel) return undefined;
  return createHash('sha256').update(JSON.stringify([race ?? null, travel ?? null])).digest('hex').slice(0, 16);
}

/**
 * Everything the generated text depends on. The same conditions give the same plan, shared by
 * everyone who asks. The travel date is not one of them: it changes nothing in the text, and
 * the plan never contains it. `raceData` is planDataVersion() of the records given to the model.
 */
export function conditionsKey(input: BriefingInput, raceData?: string): string {
  const norm = {
    version: PLAN_VERSION,
    raceData: raceData ?? null,
    raceName: input.raceName.toLowerCase().replace(/\s+/g, ' ').trim(),
    departureCountry: input.departureCountry.trim(),
    departureCity: input.departureCity.toLowerCase().trim(),
    sport: input.sport,
    passportCountry: input.passportCountry,
    // Left out for listed races, so that their keys stay as they were.
    ...(input.raceCountry && { raceCountry: input.raceCountry }),
  };
  return createHash('sha256').update(JSON.stringify(norm)).digest('hex');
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
  | { status: 'found'; id: string; briefing: Briefing }
  | { status: 'missing' }
  | { status: 'unavailable' };

/**
 * Tells a plan that does not exist apart from a store that cannot be reached, so a shared
 * link can say "try again later" instead of "not found" while the store is down.
 */
export async function cacheLookupById(id: string): Promise<CacheLookup> {
  if (!isValidBriefingId(id)) return { status: 'missing' };
  try {
    const briefing = (await getBackend().get(`briefing:${id}`)) as Briefing | null;
    // Plans stored before 2026-12-18 still carry the first reader's date.
    return briefing ? { status: 'found', id, briefing: withoutTravelDate(briefing) } : { status: 'missing' };
  } catch (error) {
    // Say so in the logs: a silent miss looks like a working cache.
    console.error('cache read failed:', error);
    return { status: 'unavailable' };
  }
}

/** The plan already made for these conditions. */
export async function cacheLookupByConditions(input: BriefingInput, raceData?: string): Promise<CacheLookup> {
  try {
    const entry = (await getBackend().get(`conditions:${conditionsKey(input, raceData)}`)) as { id?: string } | null;
    return entry?.id ? await cacheLookupById(entry.id) : { status: 'missing' };
  } catch (error) {
    console.error('cache read failed:', error);
    return { status: 'unavailable' };
  }
}

/** Stores a new plan under an ID of its own and returns the ID. */
export async function cacheSave(input: BriefingInput, briefing: Briefing, raceData?: string): Promise<string> {
  const id = newBriefingId();
  await getBackend().set(`briefing:${id}`, withoutTravelDate(briefing));
  await getBackend().set(`conditions:${conditionsKey(input, raceData)}`, { id });
  return id;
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
