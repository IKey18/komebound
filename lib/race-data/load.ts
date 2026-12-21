import type { RaceRecord } from './schema';

/**
 * The full record of one race. On the server only: the browser gets data/race-index.json.
 * Each file becomes a chunk of its own, so a request reads the one race it is about.
 */
export async function loadRaceRecord(id: string): Promise<RaceRecord | undefined> {
  if (!/^[a-z0-9]+(?:[-.][a-z0-9]+)*$/.test(id)) return undefined;
  try {
    const file = await import(`../../data/races/${id}.json`);
    return file.default as RaceRecord;
  } catch {
    return undefined;
  }
}
