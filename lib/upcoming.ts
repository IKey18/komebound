import { Photo, RACE_PHOTOS } from './photos';
import { Race, RACES } from './races';

/** Races with a photo of the host city, soonest first. Only the race month is known. */
export function upcomingWithPhotos(now: Date, count: number): { race: Race; photo: Photo }[] {
  const [current, day] = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric' })
    .format(now)
    .split('/')
    .map(Number);
  // After mid-month this month's races are treated as over.
  const wait = (month: number) => (month === current && day > 15 ? 12 : (month - current + 12) % 12);

  const seen = new Set<Photo>();
  return [...RACES]
    .sort((a, b) => wait(a.month) - wait(b.month))
    .flatMap((race) => {
      const photo = RACE_PHOTOS[race.slug];
      // Two races in one city share a photo; show the sooner one.
      if (!photo || seen.has(photo)) return [];
      seen.add(photo);
      return [{ race, photo }];
    })
    .slice(0, count);
}
