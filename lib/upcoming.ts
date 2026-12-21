import { Photo, RACE_PHOTOS } from './photos';
import { monthsUntil } from './race-filter';
import { ACTIVE_RACES, Race } from './races';

/** Races with a photo of the host city, soonest first. Only the race month is known. */
export function upcomingWithPhotos(now: Date, count: number): { race: Race; photo: Photo }[] {
  const seen = new Set<string>();
  const wait = monthsUntil(now);
  return [...ACTIVE_RACES]
    .sort((a, b) => wait(a.month) - wait(b.month))
    .flatMap((race) => {
      const photo = RACE_PHOTOS[race.slug];
      // Two races in one city share a photo; show the sooner one.
      if (!photo || seen.has(photo.image)) return [];
      seen.add(photo.image);
      return [{ race, photo }];
    })
    .slice(0, count);
}
