import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { Redis } from '@upstash/redis';
import { BriefingInput, Briefing } from './types';

const TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days
const TTL_MS = TTL_SECONDS * 1000;

// ----------------------------------------------------------------
// Storage backends — tried in order: Upstash → Filesystem → Memory
// ----------------------------------------------------------------

interface StorageBackend {
  name: string;
  get(key: string): Promise<Briefing | null>;
  set(key: string, value: Briefing): Promise<void>;
}

// 1. Upstash Redis (production, if env vars present)
const upstash: StorageBackend | null = (() => {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const client = new Redis({ url, token });
  return {
    name: 'upstash',
    async get(key) {
      try {
        const data = await client.get<Briefing>(`briefing:${key}`);
        return data ?? null;
      } catch {
        return null;
      }
    },
    async set(key, value) {
      try {
        await client.set(`briefing:${key}`, value, { ex: TTL_SECONDS });
      } catch {
        // ignore — cache write failure is non-fatal
      }
    },
  };
})();

// 2. Filesystem (local dev = persistent, Vercel = /tmp ephemeral)
const CACHE_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'race-ready', 'briefings')
  : path.join(process.cwd(), '.cache', 'briefings');

const filesystem: StorageBackend = {
  name: 'filesystem',
  async get(key) {
    try {
      const file = path.join(CACHE_DIR, `${key}.json`);
      const stat = await fs.stat(file);
      if (Date.now() - stat.mtimeMs > TTL_MS) return null;
      const data = await fs.readFile(file, 'utf-8');
      return JSON.parse(data) as Briefing;
    } catch {
      return null;
    }
  },
  async set(key, value) {
    try {
      await fs.mkdir(CACHE_DIR, { recursive: true });
      const file = path.join(CACHE_DIR, `${key}.json`);
      await fs.writeFile(file, JSON.stringify(value), 'utf-8');
    } catch {
      // ignore
    }
  },
};

const backend: StorageBackend = upstash ?? filesystem;

if (typeof window === 'undefined' && process.env.NODE_ENV !== 'test') {
  // eslint-disable-next-line no-console
  console.log(`[cache] backend: ${backend.name}`);
}

// ----------------------------------------------------------------
// Public API (stable across backends)
// ----------------------------------------------------------------

export function makeKey(input: BriefingInput): string {
  const norm = {
    raceName: input.raceName.toLowerCase().replace(/\s+/g, ' ').trim(),
    departureCountry: input.departureCountry.trim(),
    departureCity: input.departureCity.toLowerCase().trim(),
    sport: input.sport,
    passportCountry: input.passportCountry,
  };
  return createHash('sha256').update(JSON.stringify(norm)).digest('hex').slice(0, 16);
}

export async function cacheGet(input: BriefingInput): Promise<Briefing | null> {
  return cacheGetById(makeKey(input));
}

export async function cacheGetById(id: string): Promise<Briefing | null> {
  return backend.get(id);
}

export async function cacheSet(input: BriefingInput, briefing: Briefing): Promise<string> {
  const key = makeKey(input);
  await backend.set(key, briefing);
  return key;
}

export function activeBackendName(): string {
  return backend.name;
}
