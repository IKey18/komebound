import index from '../../data/travel-index.json';
import areas from '../../data/travel-areas.json';
import security from '../../data/travel-security.json';
import type { Area, AreaId, Destination, SecurityAuthority } from './schema';

/** Full travel data. On the server only: the browser gets data/travel-index.json. */

const IDS = new Map(Object.entries(index).map(([country, entry]) => [country, entry.id]));

export const AREAS = areas as unknown as Record<AreaId, Area>;
/** By destination id: the country whose airport the flight leaves from. */
export const SECURITY = security as unknown as Record<string, SecurityAuthority>;

/** 「日本」 → jp. The form names countries in Japanese. */
export const idByNameJa = (nameJa: string): string | undefined =>
  Object.values(index).find((entry) => entry.nameJa === nameJa)?.id;

/** `country` as races write it. Undefined when nobody has made a file for it. */
export async function loadDestination(country: string): Promise<Destination | undefined> {
  const id = IDS.get(country);
  if (!id) return undefined;
  try {
    const file = await import(`../../data/travel/${id}.json`);
    return file.default as Destination;
  } catch {
    return undefined;
  }
}
