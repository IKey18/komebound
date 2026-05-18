import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import { BriefingInput, Briefing } from './types';

const CACHE_DIR = path.join(process.cwd(), '.cache', 'briefings');
const TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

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
  try {
    const file = path.join(CACHE_DIR, `${id}.json`);
    const stat = await fs.stat(file);
    if (Date.now() - stat.mtimeMs > TTL_MS) return null;
    const data = await fs.readFile(file, 'utf-8');
    return JSON.parse(data) as Briefing;
  } catch {
    return null;
  }
}

export async function cacheSet(input: BriefingInput, briefing: Briefing): Promise<string> {
  const key = makeKey(input);
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    const file = path.join(CACHE_DIR, `${key}.json`);
    await fs.writeFile(file, JSON.stringify(briefing), 'utf-8');
  } catch {
    // cache write failed — not fatal
  }
  return key;
}
