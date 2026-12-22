import { FactGroup, groupOf, nextEdition, RECHECK_DAYS, editionDays, topicsFor } from '../lib/race-data/facts';
import { Day, RaceRecord, TOPICS } from '../lib/race-data/schema';
import { addDays, daysUntil, entryOf, interval } from './schedule';

/**
 * How many pages a person has to open in a year, by playing the schedule through week by week.
 * Everything due in a week is read together. After a race its next year is looked up, and the
 * race then comes round again after 52 weeks. What the pages say is taken not to change.
 */

export interface Workload {
  races: number;
  /** Pages opened in an average month to see that nothing has changed. */
  rechecks: number;
  /** Races a month whose next year has to be looked up and entered. */
  newEditions: number;
  minutes: number;
}

/** Assumed, not measured: a look at a known page, and entering a new year of a race. */
export const MINUTES = { recheck: 3, newEdition: 12 };
/** A page this many races were read on is a calendar: it does not multiply with the races. */
const CALENDAR = 5;

interface Track {
  page: string;
  group: FactGroup;
  seen: Day;
}

/** `policy`: the schedule in use, or every fact at the fixed intervals the pages use. */
export function workload(races: RaceRecord[], count: number, today: Day, policy: 'schedule' | 'fixed' = 'schedule'): Workload {
  const active = races.filter((r) => !r.ended);
  const uses = new Map<string, Set<string>>();
  for (const race of active) for (const { page } of tracks(race, today)) uses.set(page, (uses.get(page) ?? new Set()).add(race.id));

  let rechecks = 0;
  let newEditions = 0;
  const weeks = 52;
  const all = Array.from({ length: count }, (_, n) => {
    // Evenly spread over the list, so that a part of it has the same mix; beyond it, copies.
    const race = active[count < active.length ? Math.floor((n * active.length) / count) : n % active.length];
    const copy = Math.floor(n / active.length);
    const edition = nextEdition(race, today);
    return {
      entry: entryOf(edition),
      raceDay: (edition && editionDays(edition)?.start) ?? addDays(today, 180),
      tracks: tracks(race, today).map((t) => ({ ...t, page: copy > 0 && uses.get(t.page)!.size < CALENDAR ? `${t.page}#${copy}` : t.page })),
    };
  });
  for (let week = 1; week <= weeks; week++) {
    const day = addDays(today, week * 7);
    const pages = new Set<string>();
    for (const race of all) {
      if (race.raceDay < day) {
        newEditions++;
        race.raceDay = addDays(race.raceDay, 364);
        for (const track of race.tracks) track.seen = day;
      }
      for (const track of race.tracks) {
        const days = policy === 'fixed' ? RECHECK_DAYS[track.group] : interval(track.group, race.raceDay, day, race.entry);
        if (daysUntil(day, track.seen) <= days) continue;
        pages.add(track.page);
        track.seen = day;
      }
    }
    rechecks += pages.size;
  }
  const monthly = (n: number) => Math.round(n / 12);
  return {
    races: count,
    rechecks: monthly(rechecks),
    newEditions: monthly(newEditions),
    minutes: Math.round((rechecks * MINUTES.recheck + newEditions * MINUTES.newEdition) / 12),
  };
}

/** What is on file about the race, spread over the past so that not everything is due at once. */
function tracks(race: RaceRecord, today: Day): Track[] {
  const edition = nextEdition(race, today);
  const facts: [FactGroup, object | undefined][] = [
    ['basics', race.basics],
    ...Object.values(race.facts ?? {}).map((f): [FactGroup, object] => ['basics', f]),
    ['dates', edition?.dates],
    ['registration', edition?.registration],
    ['registration', edition?.fee],
    ...topicsFor(race)
      .filter((id) => TOPICS[id].scope === 'edition')
      .map((id): [FactGroup, object | undefined] => [groupOf(id), edition?.facts?.[id]]),
  ];
  const spread = [...race.id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 997, 7);
  return facts.flatMap(([group, fact]) =>
    fact && 'source' in fact ? [{ page: fact.source as string, group, seen: addDays(today, -(spread % RECHECK_DAYS[group])) }] : [],
  );
}
