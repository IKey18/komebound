import { todayInJapan } from '../day';
import { findRaceByName } from '../travel';
import {
  checkedOn,
  EditionState,
  editionState,
  groupOf,
  isOvertaken,
  isStale,
  lastEdition,
  nextEdition,
  officialHosts,
  topicsFor,
} from './facts';
import { loadRaceRecord } from './load';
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
} from './schema';

/**
 * Everything the directory knows about a race, sorted by how far it can be relied on: the
 * input for writing a plan. Nothing calls it yet; the plan is still written from the search
 * alone.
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
  source?: string;
  checkedOn?: Day;
  reason?: string;
  claims?: ({ text: string } & Evidence)[];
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
  /** Addresses worth reading, best first. */
  officialUrls: string[];
  /** Sites whose word counts as official. */
  officialHosts: string[];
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

const NOTHING: Record<string, string> = { dates: '公式に未発表', registration: 'エントリー不要', fee: '無料' };

function item<T>(
  key: string,
  label: string,
  fact: Fact<T> | undefined,
  text: (value: T) => string,
  today: Day,
  overtaken = false,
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
  if (overtaken) return { ...base, trust: 'verify', reason: '受付の日付を過ぎている' };
  if (isStale(fact.checkedOn, groupOf(key), today)) return { ...base, trust: 'verify', reason: '確認から日が経っている' };
  if (fact.status === 'reported') return { ...base, trust: 'verify', reason: '公式ではなく第三者の情報' };
  return { ...base, trust: fact.status };
}

export function raceContext(race: RaceRecord, today: Day): RaceContext {
  const edition = nextEdition(race, today);
  const previous = lastEdition(race, today);
  const registration = edition?.registration;
  const overtaken =
    registration !== undefined && 'value' in registration && isOvertaken(registration.value, today);

  const items: ContextItem[] = race.ended
    ? []
    : [
        item('dates', '開催日', edition?.dates, (v) => datesText(v, race), today),
        // The host town is settled by the race itself unless this edition says otherwise.
        edition?.place
          ? item('place', '開催地', edition.place, (v) => placeText(v, race), today)
          : basicsItem(race, today),
        item('registration', 'エントリー', registration, (v) => registrationText(v, race), today, overtaken),
        ...(edition?.fee ? [item('fee', '参加費', edition.fee, (v) => feeText(v, race), today)] : []),
        ...topicsFor(race).flatMap((id) => {
          const { label, scope, critical } = TOPICS[id];
          const fact = scope === 'race' ? race.facts?.[id] : edition?.facts?.[id];
          // "Unknown" is only worth saying where it can keep someone from starting.
          return fact || critical ? [item(id, label, fact, (v) => notesText(v, race), today)] : [];
        }),
      ];

  const pages = edition?.pages;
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
    officialUrls: [
      ...new Set([pages?.race, pages?.entry, pages?.guide, race.website].filter((u): u is string => Boolean(u))),
    ],
    officialHosts: officialHosts(race),
  };
}

function basicsItem(race: RaceRecord, today: Day): ContextItem {
  const text = `${race.place.city}, ${race.place.country}`;
  const check = race.basics;
  const base = { key: 'place', label: '開催地', text };
  if (check.status === 'unverified') return { ...base, trust: 'verify', reason: check.note ?? '出典の記録が無い' };
  const evidence = { source: check.source, checkedOn: checkedOn(check) };
  if (isStale(check.checkedOn, 'basics', today)) return { ...base, ...evidence, trust: 'verify', reason: '確認から日が経っている' };
  if (check.status === 'reported') return { ...base, ...evidence, trust: 'verify', reason: '公式ではなく第三者の情報' };
  return { ...base, ...evidence, trust: 'confirmed' };
}

/** For a race name as typed in the form. Undefined when the race is not in the directory. */
export async function findRaceContext(name: string, now: Date = new Date()): Promise<RaceContext | undefined> {
  const listed = findRaceByName(name);
  const record = listed && (await loadRaceRecord(listed.slug));
  return record && raceContext(record, todayInJapan(now));
}
