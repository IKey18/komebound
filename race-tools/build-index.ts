import { raceSport } from '../lib/race-data/facts';
import { FORMATS, RacePhoto, RaceRecord } from '../lib/race-data/schema';
import type { Race } from '../lib/races';

/**
 * What the browser needs to list, search and place every race, and nothing else: sources,
 * editions and requirements stay in data/races/. Written by `npm run races build`.
 */

/** Curated order first, then by name. Ties in the directory's sorting keep this order. */
export function inOrder(records: RaceRecord[]): RaceRecord[] {
  return [...records].sort(
    (a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) || (a.id < b.id ? -1 : 1),
  );
}

function distanceOf({ events: [main] }: RaceRecord): string | undefined {
  const km = main.distanceKm && `${main.distanceKm}km`;
  const climb = km && main.climbM && `・累積標高${main.climbM.toLocaleString('en-US')}m`;
  return main.distanceText ?? (climb ? km + climb : undefined) ?? FORMATS[main.format].distance ?? (km || undefined);
}

export function buildIndex(records: RaceRecord[]): Race[] {
  return inOrder(records).map((race) => ({
    slug: race.id,
    name: race.name,
    nameJa: race.nameJa,
    aliases: race.aliases,
    formerNames: race.formerNames,
    sport: raceSport(race),
    // Only where the sport leaves it open: an ultramarathon can be on roads or on trails.
    discipline: raceSport(race) === 'ultramarathon' || raceSport(race) === 'other' ? race.discipline : undefined,
    distance: distanceOf(race),
    country: race.place.country,
    city: race.place.city,
    cityJa: race.place.cityJa,
    coords: race.place.coords,
    timeZone: race.place.timeZone,
    month: race.month,
    website: race.website,
    description: race.description,
    badge: race.badge,
    ended: race.ended && { note: race.ended.note, source: race.ended.source, successor: race.ended.successor },
  }));
}

export function buildPhotos(records: RaceRecord[]): Record<string, Omit<RacePhoto, 'license'>> {
  return Object.fromEntries(
    inOrder(records).flatMap(({ id, photo }) => {
      if (!photo) return [];
      const { image, page, author, place, position } = photo;
      return [[id, { image, page, author, place, ...(position && { position }) }]];
    }),
  );
}
