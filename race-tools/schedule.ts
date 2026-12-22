import { daysBetween, isoDay, parseDay } from '../lib/day';
import { FactGroup, RECHECK_DAYS } from '../lib/race-data/facts';
import { Day, Edition, RaceRecord, Registration } from '../lib/race-data/schema';

/**
 * When a person should look something up again. The pages say 要再確認 after RECHECK_DAYS and
 * go on doing so; this only decides what is worth a person's time, because reading every
 * entry page every 30 days does not work with hundreds of races.
 */

export const daysUntil = (day: Day, today: Day) => daysBetween(parseDay(today)!, parseDay(day)!);

/** From here on people book flights, so everything about the year is read at the shorter interval. */
export const SOON = 180;

/** Days between two looks at a fact of the coming edition. */
export function interval(group: FactGroup, raceDay: Day | undefined, today: Day, entry?: Registration): number {
  const soon = raceDay !== undefined && daysUntil(raceDay, today) <= SOON;
  if (group === 'registration') {
    // Closed or sold out: nothing more to miss, apart from the odd resale.
    if (entry?.state === 'closed' || entry?.state === 'sold_out') return 120;
    // The opening day is known: `overtaken` brings it back on that day.
    if (entry?.state === 'not_yet' && entry.opensOn) return Math.max(RECHECK_DAYS.registration, 90);
    return soon ? RECHECK_DAYS.registration : 90;
  }
  if (group === 'dates' || group === 'place') return soon || !raceDay ? RECHECK_DAYS[group] : 180;
  return RECHECK_DAYS[group];
}

export const isDue = (checkedOn: Day, days: number, today: Day) => daysUntil(today, checkedOn) > days;

/** Races many people look for: the majors, the series finals, and those given a place in the lists. */
export const isPopular = (race: RaceRecord) => race.order !== undefined || race.series?.includes('wmm') === true;

export const entryOf = (edition: Edition | undefined): Registration | undefined =>
  edition?.registration && 'value' in edition.registration ? edition.registration.value : undefined;

export const addDays = (day: Day, days: number): Day => isoDay(new Date(parseDay(day)!.getTime() + days * 86_400_000));
