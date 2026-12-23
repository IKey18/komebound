import { todayInJapan } from '../day';
import { findRaceByName, isRaceItself } from '../travel';
import {
  checkedOn,
  EditionState,
  editionState,
  groupOf,
  isOvertaken,
  isStale,
  lastEdition,
  lastEntryDay,
  lastFreshDay,
  nextEdition,
  officialHosts,
  planStatus,
  topicsFor,
} from './facts';
import { loadRaceRecord } from './load';
import type { RegistrationStatus } from '../types';
import {
  Day,
  Edition,
  EditionDates,
  EditionPlace,
  Ended,
  ENTRY_METHODS,
  ENTRY_STATES,
  Evidence,
  Fact,
  Fee,
  FORMATS,
  Note,
  RaceRecord,
  Registration,
  SERIES,
  TOPICS,
  TopicId,
} from './schema';

/**
 * Everything the directory knows about a race, sorted by how far it can be relied on: the
 * input for writing a plan. lib/claude.ts hands it to the model as text (./prompt.ts), next to
 * what the search finds.
 *
 * The directory is not the latest word. Whoever uses this has to state "confirmed" items with
 * their date, look the "verify" ones up again, and say that "unknown" ones are not known.
 */

/**
 * confirmed  read on an official page, recently enough for this kind of fact
 * none       confirmed that there is no such requirement, or no announcement yet
 * verify     there is a value, but `reason` says why it needs another look
 * conflict   sources disagree; `claims` has all of them
 * unknown    nobody has checked. Not the same as "none"
 */
export type Trust = 'confirmed' | 'none' | 'verify' | 'conflict' | 'unknown';

export interface ContextItem {
  key: string;
  label: string;
  trust: Trust;
  /** Ready to quote, in Japanese. Empty for "unknown". */
  text: string;
  /** The same, one statement each, when there are several: a list on the page, items on the checklist. */
  lines?: string[];
  source?: string;
  checkedOn?: Day;
  reason?: string;
  claims?: ({ text: string } & Evidence)[];
  /**
   * Last day a confirmed or "none" item counts as such. Past it, whoever shows the item later
   * (a plan opened weeks after it was made) has to treat it as one to check again, for `expiry`.
   */
  validThrough?: Day;
  expiry?: string;
  /**
   * Unknown, but this race is of a kind that usually asks for it: say so in full, instead of
   * naming it among what nobody has checked.
   */
  likely?: boolean;
}

export interface RaceContext {
  id: string;
  name: string;
  nameJa: string;
  /** Other names, so that a page about the race under one of them is recognised. */
  otherNames: string[];
  series: string[];
  events: { name: string; format: string; distanceKm?: number; climbM?: number; divisions?: string[] }[];
  place: { country: string; city: string; cityJa: string };
  usualMonth: number;
  /** Set when the race is no longer held. There is no edition then. */
  ended?: Ended;
  /** The edition to plan for; undefined when the directory has none yet. */
  edition?: { year: number; name: string; state: EditionState; pages: Edition['pages'] };
  /** The one before, for "last time it was …". Its rules may no longer hold. */
  previousYear?: number;
  items: ContextItem[];
  /**
   * What the edition before did, for what this one has not said yet. Kept out of `items`, so that
   * nothing can take it for this year's. For the page only: the prompt does not mention it.
   */
  reference?: { year: number; items: ContextItem[] };
  /** Addresses worth reading, best first. */
  officialUrls: string[];
  /** Sites whose word counts as official. */
  officialHosts: string[];
  /**
   * The dates and the entry as values, for code that compares them with a plan. How far they
   * can be trusted is up to the "dates" and "registration" items.
   */
  values?: {
    /** `main` is the day of the race's first event, the one that stands for the race. */
    dates?: { start: Day; end: Day; main: Day };
    entry?: { status: RegistrationStatus; closesOn?: Day };
  };
}

/* ---------- Values in words ---------- */

const eventName = (id: string, race: RaceRecord) => race.events.find((e) => e.id === id)?.name ?? id;
const join = (parts: (string | number | undefined | false)[], by = '、') => parts.filter(Boolean).join(by);

export const datesText = ({ start, end, byEvent }: EditionDates, race: RaceRecord): string => {
  const single = Object.entries(byEvent ?? {}).map(
    ([id, day]) => `${eventName(id, race)}は${day}`,
  );
  return `${end ? `${start}〜${end}` : start}${single.length ? `（${single.join('、')}）` : ''}`;
};
export const placeText = ({ city, venue }: EditionPlace, race: RaceRecord): string =>
  join([city ?? race.place.city, venue && `会場：${venue}`]);
export const registrationText = ({ state, byEvent, methods, opensOn, closesOn }: Registration, race: RaceRecord): string =>
  join([
    state && ENTRY_STATES[state],
    ...Object.entries(byEvent ?? {}).map(([id, s]) => `${eventName(id, race)}は${ENTRY_STATES[s]}`),
    methods?.length && `参加方法：${methods.map((m) => ENTRY_METHODS[m]).join('・')}`,
    opensOn && `受付開始：${opensOn}`,
    closesOn && `締切：${closesOn}`,
  ]);
export const feeText = (fees: Fee[], race: RaceRecord): string =>
  fees
    .map((f) => join([f.event && eventName(f.event, race), `${f.amount} ${f.currency}`], ' '))
    .join('、');

/** 「…（TDSのみ、日本国籍）」 */
export function noteText(note: Note, race: RaceRecord): string {
  const { events, nationalities, category, entry } = note.for ?? {};
  const limits = join([
    events?.map((id) => eventName(id, race)).join('・'),
    nationalities && `${nationalities.join('・')}国籍`,
    category,
    entry,
  ]);
  return limits ? `${note.text}（対象：${limits}）` : note.text;
}
export const notesText = (notes: Note[], race: RaceRecord): string => notes.map((n) => noteText(n, race)).join('。');

/* ---------- The context ---------- */

/** What tends to stay alike from year to year and helps to plan before the guide is out. */
const REFERENCE_TOPICS: TopicId[] = [
  'kit', 'wetsuit', 'cutoff', 'checkIn', 'startFinish', 'transition', 'bags', 'access', 'stay', 'aid', 'equipment', 'rental',
];

function referenceItems(race: RaceRecord, edition: Edition | undefined, previous: Edition, today: Day): ContextItem[] {
  return REFERENCE_TOPICS.flatMap((id) => {
    const fact = previous.facts?.[id];
    if (!fact || edition?.facts?.[id] || (fact.status !== 'confirmed' && fact.status !== 'reported')) return [];
    const { key, label, text, lines, source, checkedOn } = topicItem(id, fact, race, today);
    return [{ key, label, text, lines, source, checkedOn, trust: 'verify' as const, reason: `${previous.year}年大会の内容` }];
  });
}

function topicItem(id: TopicId, fact: Fact<Note[]> | undefined, race: RaceRecord, today: Day): ContextItem {
  const found = item(id, TOPICS[id].label, fact, (v) => notesText(v, race), today);
  const notes = fact && 'value' in fact ? fact.value : [];
  return notes.length > 1 ? { ...found, lines: notes.map((note) => noteText(note, race)) } : found;
}

const NOTHING: Record<string, string> = { dates: '公式に未発表', registration: 'エントリー不要', fee: '無料' };

function item<T>(
  key: string,
  label: string,
  fact: Fact<T> | undefined,
  text: (value: T) => string,
  today: Day,
  overtaken = false,
  /** Registration only: the last day its state can hold, set by its own dates. */
  entryUntil?: Day,
): ContextItem {
  if (!fact) return { key, label, trust: 'unknown', text: '' };
  if (fact.status === 'conflict') {
    return {
      key,
      label,
      trust: 'conflict',
      text: '',
      reason: '情報源によって内容が違う',
      claims: fact.claims.map(({ value, ...evidence }) => ({ text: text(value), ...evidence })),
    };
  }
  if (fact.status === 'unverified') {
    return { key, label, trust: 'verify', text: text(fact.value), reason: fact.note ?? '出典の記録が無い' };
  }
  const base = {
    key,
    label,
    text: join([fact.status === 'none' ? (NOTHING[key] ?? '該当なし') : text(fact.value), fact.note], '。'),
    source: fact.source,
    checkedOn: fact.checkedOn,
  };
  if (overtaken) return { ...base, trust: 'verify', reason: OVERTAKEN };
  if (isStale(fact.checkedOn, groupOf(key), today)) return { ...base, trust: 'verify', reason: OLD };
  if (fact.status === 'reported') return { ...base, trust: 'verify', reason: '公式ではなく第三者の情報' };
  const fresh = lastFreshDay(fact.checkedOn, groupOf(key));
  const until =
    entryUntil !== undefined && entryUntil < fresh
      ? { validThrough: entryUntil, expiry: OVERTAKEN }
      : { validThrough: fresh, expiry: OLD };
  return { ...base, trust: fact.status, ...until };
}

const OLD = '確認から日が経っている';
const OVERTAKEN = '受付の日付を過ぎている';

/** Countries whose athletics federation asks foreign runners for proof of health. */
const HEALTH_PROOF = ['France', 'Italy'];

function isLikely(id: string, race: RaceRecord, entry?: Registration): boolean {
  if (id === 'qualification') return Boolean(entry?.methods?.some((m) => m === 'qualification' || m === 'invitation'));
  if (id === 'medical') return HEALTH_PROOF.includes(race.place.country);
  return false;
}

export function raceContext(race: RaceRecord, today: Day): RaceContext {
  const edition = nextEdition(race, today);
  const previous = lastEdition(race, today);
  const registration = edition?.registration;
  const entry = registration && 'value' in registration ? registration.value : undefined;
  const overtaken = entry !== undefined && isOvertaken(entry, today);
  const dates = edition?.dates && 'value' in edition.dates ? edition.dates.value : undefined;

  const items: ContextItem[] = race.ended
    ? []
    : [
        item('dates', '開催日', edition?.dates, (v) => datesText(v, race), today),
        // The host town is settled by the race itself unless this edition says otherwise.
        edition?.place
          ? item('place', '開催地', edition.place, (v) => placeText(v, race), today)
          : basicsItem(race, today),
        item('registration', 'エントリー', registration, (v) => registrationText(v, race), today, overtaken, entry && lastEntryDay(entry)),
        ...(edition?.fee ? [item('fee', '参加費', edition.fee, (v) => feeText(v, race), today)] : []),
        ...topicsFor(race).flatMap((id) => {
          const { scope, critical } = TOPICS[id];
          const fact = scope === 'race' ? race.facts?.[id] : edition?.facts?.[id];
          // "Unknown" is only worth saying where it can keep someone from starting.
          if (!fact && !critical) return [];
          const found = topicItem(id, fact, race, today);
          return [!fact && isLikely(id, race, entry) ? { ...found, likely: true } : found];
        }),
      ];

  const pages = edition?.pages;
  const reference = !race.ended && previous ? referenceItems(race, edition, previous, today) : [];
  return {
    id: race.id,
    name: race.name,
    nameJa: race.nameJa,
    otherNames: [...(race.aliases ?? []), ...(race.formerNames ?? [])],
    series: (race.series ?? []).map((id) => SERIES[id].label),
    events: race.events.map(({ name, format, distanceKm, climbM, divisions }) => ({
      name,
      format: FORMATS[format].label,
      distanceKm,
      climbM,
      divisions,
    })),
    place: { country: race.place.country, city: race.place.city, cityJa: race.place.cityJa },
    usualMonth: race.month,
    ended: race.ended,
    edition: edition && {
      year: edition.year,
      name: edition.name ?? race.name,
      state: editionState(edition, today),
      pages,
    },
    previousYear: previous?.year,
    items,
    ...(previous && reference.length > 0 && { reference: { year: previous.year, items: reference } }),
    officialUrls: [
      ...new Set([pages?.race, pages?.entry, pages?.guide, race.website].filter((u): u is string => Boolean(u))),
    ],
    officialHosts: officialHosts(race),
    values: race.ended
      ? undefined
      : {
          dates: dates && {
            start: dates.start,
            end: dates.end ?? dates.start,
            main: dates.byEvent?.[race.events[0].id] ?? dates.start,
          },
          entry: entry && { status: planStatus(entry), closesOn: entry.closesOn },
        },
  };
}

function basicsItem(race: RaceRecord, today: Day): ContextItem {
  const text = `${race.place.city}, ${race.place.country}`;
  const check = race.basics;
  const base = { key: 'place', label: '開催地', text };
  if (check.status === 'unverified') return { ...base, trust: 'verify', reason: check.note ?? '出典の記録が無い' };
  const evidence = { source: check.source, checkedOn: checkedOn(check) };
  if (isStale(check.checkedOn, 'basics', today)) return { ...base, ...evidence, trust: 'verify', reason: OLD };
  if (check.status === 'reported') return { ...base, ...evidence, trust: 'verify', reason: '公式ではなく第三者の情報' };
  return { ...base, ...evidence, trust: 'confirmed', validThrough: lastFreshDay(check.checkedOn, 'basics'), expiry: OLD };
}

/**
 * For a race name as typed in the form. Undefined when the race is not in the directory, or when
 * the name adds something that may make it another event: the page shows the record as confirmed.
 */
export async function findRaceContext(name: string, now: Date = new Date()): Promise<RaceContext | undefined> {
  const listed = findRaceByName(name);
  if (!listed || !isRaceItself(listed, name)) return undefined;
  const record = await loadRaceRecord(listed.slug);
  return record && raceContext(record, todayInJapan(now));
}
