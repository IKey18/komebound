import { Photo, RACE_PHOTOS } from './photos';
import { monthsUntil } from './race-filter';
import { ACTIVE_RACES, Race } from './races';

/** Races with a photo of the host city, soonest first. Only the race month is known. */
export function upcomingWithPhotos(now: Date, count: number): { race: Race; photo: Photo }[] {
  const seen = new Set<Photo>();
  return [...ACTIVE_RACES]
    .sort((a, b) => monthsUntil(a.month, now) - monthsUntil(b.month, now))
    .flatMap((race) => {
      const photo = RACE_PHOTOS[race.slug];
      // Two races in one city share a photo; show the sooner one.
      if (!photo || seen.has(photo)) return [];
      seen.add(photo);
      return [{ race, photo }];
    })
    .slice(0, count);
}
