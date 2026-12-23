import { daysBetween, isoDay, parseDay } from '../day';
import { isPublicBody } from '../source-kind';
import type { RegistrationStatus, Sport } from '../types';
import {
  Check,
  Day,
  Edition,
  Fact,
  FORMATS,
  RaceRecord,
  Registration,
  SERIES,
  TOPICS,
  TopicId,
} from './schema';

/** Reading a race record on a given day: which edition is next, who said what, what is too old. */

/* ---------- Sources ---------- */

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');

export function officialHosts(race: Pick<RaceRecord, 'website' | 'officialHosts' | 'series'>): string[] {
  return [
    ...new Set([
      hostOf(race.website),
      ...(race.officialHosts ?? []),
      ...(race.series ?? []).flatMap((id) => SERIES[id]?.hosts ?? []),
    ]),
  ];
}

export type SourceKind = 'official' | 'public' | 'third-party';

/** Worked out from the address and never typed in, so a news site cannot be recorded as official. */
export function sourceKind(url: string, race: Pick<RaceRecord, 'website' | 'officialHosts' | 'series'>): SourceKind {
  const host = hostOf(url);
  if (officialHosts(race).some((own) => host === own || host.endsWith(`.${own}`))) return 'official';
  return isPublicBody(host) ? 'public' : 'third-party';
}

/* ---------- Editions ---------- */

/** The days of an edition, if anyone has given any. In a conflict nobody's are taken. */
export function editionDays(edition: Edition): { start: Day; end: Day } | undefined {
  const dates = edition.dates;
  if (!dates || !('value' in dates)) return undefined;
  return { start: dates.value.start, end: dates.value.end ?? dates.value.start };
}

export const isOver = (edition: Edition, today: Day): boolean => {
  const days = editionDays(edition);
  return days ? days.end < today : edition.year < Number(today.slice(0, 4));
};

export type EditionState = 'scheduled' | 'unannounced' | 'unknown' | 'held' | 'postponed' | 'cancelled';

export const EDITION_STATES: Record<EditionState, string> = {
  scheduled: '開催予定',
  unannounced: '開催日未発表',
  unknown: '開催日未確認',
  held: '開催済み',
  postponed: '延期',
  cancelled: '中止',
};

/** "held" follows from the date, so nobody has to change a file when a race has been run. */
export function editionState(edition: Edition, today: Day): EditionState {
  if (edition.disruption) return edition.disruption.kind;
  if (isOver(edition, today)) return 'held';
  if (edition.dates?.status === 'none') return 'unannounced';
  return editionDays(edition) ? 'scheduled' : 'unknown';
}

/** The one to prepare for. Undefined when the next year has not been added yet. */
export function nextEdition(race: RaceRecord, today: Day): Edition | undefined {
  if (race.ended) return undefined;
  return race.editions
    .filter((e) => !isOver(e, today) && e.disruption?.kind !== 'cancelled')
    .sort((a, b) => a.year - b.year)[0];
}

export function lastEdition(race: RaceRecord, today: Day): Edition | undefined {
  return race.editions
    .filter((e) => isOver(e, today) && e.disruption?.kind !== 'cancelled')
    .sort((a, b) => b.year - a.year)[0];
}

/* ---------- Age ---------- */

/** Days after which a fact about a coming edition has to be read again. */
export const RECHECK_DAYS = {
  /** Races sell out within weeks. */
  registration: 30,
  dates: 90,
  place: 90,
  /** Rules for a year are published once, then corrected now and then. */
  rules: 180,
  basics: 365,
} as const;
export type FactGroup = keyof typeof RECHECK_DAYS;

export const groupOf = (key: string): FactGroup =>
  key === 'registration' || key === 'fee' ? 'registration' : key === 'dates' || key === 'place' ? key : 'rules';

export function isStale(checkedOn: Day, group: FactGroup, today: Day): boolean {
  return daysBetween(parseDay(checkedOn)!, parseDay(today)!) > RECHECK_DAYS[group];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const shiftDay = (day: Day, days: number): Day => isoDay(new Date(parseDay(day)!.getTime() + days * DAY_MS));

/** The last day isStale still says no: whoever shows the fact later can tell when it went old. */
export const lastFreshDay = (checkedOn: Day, group: FactGroup): Day => shiftDay(checkedOn, RECHECK_DAYS[group]);

/** The last day isOvertaken still says no, if its dates can ever overtake it. */
export function lastEntryDay({ state, opensOn, closesOn }: Registration): Day | undefined {
  const days = [
    state === 'not_yet' && opensOn ? shiftDay(opensOn, -1) : undefined,
    (state === 'not_yet' || state === 'open') && closesOn ? closesOn : undefined,
  ].filter((day): day is Day => day !== undefined);
  return days.sort()[0];
}

/** The day a fact or check was last read, if ever. The oldest one in a conflict. */
export function checkedOn(fact: Fact<unknown> | Check): Day | undefined {
  if (fact.status === 'conflict') return fact.claims.map((c) => c.checkedOn).sort()[0];
  return 'checkedOn' in fact ? fact.checkedOn : undefined;
}

/** A state that its own dates have overtaken: "open" after the closing day. */
export function isOvertaken(registration: Registration, today: Day): boolean {
  const { state, opensOn, closesOn } = registration;
  return (
    (state === 'not_yet' && opensOn !== undefined && opensOn <= today) ||
    ((state === 'not_yet' || state === 'open') && closesOn !== undefined && closesOn < today)
  );
}

/* ---------- In the words of the rest of the app ---------- */

/** Category of the filter and the form. */
export const raceSport = (race: Pick<RaceRecord, 'events'>): Sport => FORMATS[race.events[0].format].sport;

/** The status a generated plan uses, for comparing the two. */
export function planStatus(registration: Registration | undefined): RegistrationStatus {
  switch (registration?.state) {
    case 'open':
    case 'not_yet':
      return registration.state;
    case 'closed':
    case 'sold_out':
      return 'closed';
    default:
      return 'unknown';
  }
}

/** Topics that can matter for this race, in the order of the table. */
export function topicsFor(race: Pick<RaceRecord, 'discipline'>): TopicId[] {
  return (Object.keys(TOPICS) as TopicId[]).filter(
    (id) => TOPICS[id].disciplines?.includes(race.discipline) ?? true,
  );
}

/** First day of the next edition with a date, however sure it is: only used to see which rules hold by then. */
export function nextRaceDay({ editions }: RaceRecord, today: Day): Day | undefined {
  return editions
    .flatMap(({ dates }) => (dates && 'value' in dates && dates.value.start >= today ? [dates.value.start] : []))
    .sort()[0];
}
