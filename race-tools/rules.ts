import ISO from '../data/country-iso.json';
import { countryInfo, countryNameJa } from '../lib/countries';
import { daysBetween, parseDay } from '../lib/day';
import { editionDays, isOvertaken, sourceKind } from '../lib/race-data/facts';
import {
  Check,
  Day,
  DISCIPLINES,
  Edition,
  EditionDates,
  Evidence,
  Fact,
  FORMATS,
  Note,
  RaceRecord,
  Registration,
  SERIES,
  TopicFacts,
  TOPICS,
  TopicId,
} from '../lib/race-data/schema';
import { BADGE_LABELS, regionOf } from '../lib/race-filter';
import { greatCircleKm, nameKey, utcOffsetMinutes } from '../lib/travel';
import { COUNTRY_BOXES } from './country-boxes';
import { checkShape } from './shape';

/**
 * Whether the data can be right. An error is something that cannot be; a warning is something
 * a person should look at, and may be fine. Nothing is ever corrected here.
 *
 * What has merely become old is not a mistake and not found here but in review.ts, so that
 * the tests do not start failing one day without anybody having touched a file.
 */

export interface Problem {
  level: 'error' | 'warning';
  race: string;
  at: string;
  message: string;
}

type Report = (level: Problem['level'], at: string, message: string) => void;

/** Addresses reserved for examples; also where the synthetic races of the tests live. */
const MADE_UP = /(^|\.)(example|test|invalid|localhost)$|(^|\.)example\.(com|org|net)$/;

/* ---------- One race ---------- */

export function checkRace(race: RaceRecord, today: Day): Problem[] {
  const problems: Problem[] = [];
  const report: Report = (level, at, message) => problems.push({ level, race: race.id, at, message });

  for (const [at, url] of urlsOf(race)) {
    if (MADE_UP.test(new URL(url).hostname)) report('error', at, `架空のアドレス：${url}`);
  }
  checkPlace(race, report);
  checkEvents(race, report);
  checkEvidence('basics', race.basics, race, today, report);
  checkTopics('facts', race.facts, race, today, report);
  if (race.badge && !Object.hasOwn(BADGE_LABELS, race.badge)) {
    report('error', 'badge', `表示名が無い：${race.badge}（lib/race-filter.ts の BADGE_LABELS）`);
  }

  race.editions.forEach((edition, i) => {
    if (i > 0 && race.editions[i - 1].year >= edition.year) report('error', 'editions', '開催年が古い順に並んでいない、または重なっている');
    checkEdition(edition, race, today, report);
  });

  if (race.ended) {
    checkDay('ended.checkedOn', race.ended.checkedOn, today, report);
    for (const e of race.editions) {
      const days = editionDays(e);
      if (days && days.end > race.ended.checkedOn && !e.disruption) {
        report('error', `editions.${e.year}`, '終了した大会に、その後の開催日がある');
      }
    }
  }
  return problems;
}

function checkPlace({ place }: RaceRecord, report: Report) {
  const { country, coords } = place;
  if (!Object.hasOwn(ISO, country)) report('error', 'place.country', `国旗が無い国：${country}（data/country-iso.json に足して npm run flags）`);
  if (!regionOf({ country })) report('error', 'place.country', `地域が決まっていない国：${country}（lib/race-filter.ts の REGION_COUNTRIES）`);
  // The name is part of the race; money, plugs and entry rules are not. `review` asks for those.
  if (!countryNameJa(country)) report('error', 'place.country', `日本語の国名が無い：${country}（lib/countries.ts の NAMES_ONLY）`);

  const box = COUNTRY_BOXES[country];
  if (!box) report('warning', 'place.coords', `座標を確かめられない国：${country}（race-tools/country-boxes.ts）`);
  else if (coords[0] < box[0] || coords[0] > box[2] || coords[1] < box[1] || coords[1] > box[3]) {
    report('error', 'place.coords', `${country} の外にある：経度${coords[0]}・緯度${coords[1]}`);
  }

  const timeZone = place.timeZone ?? countryInfo(country)?.timeZone;
  if (!timeZone) return report('error', 'place.timeZone', '時差を計算できない。国の渡航情報が無い国では timeZone を大会に書く');
  // Clocks follow the sun to within about three hours, daylight saving left out.
  const winter = new Date(coords[1] < 0 ? '2027-07-01T00:00:00Z' : '2027-01-15T00:00:00Z');
  if (Math.abs(utcOffsetMinutes(timeZone, winter) / 60 - coords[0] / 15) > 3.1) {
    report('error', 'place.timeZone', `${timeZone} と経度${coords[0]}が合わない`);
  }
}

function checkEvents(race: RaceRecord, report: Report) {
  const ids = race.events.map((e) => e.id);
  if (new Set(ids).size < ids.length) report('error', 'events', '同じIDの種目がある');
  for (const event of race.events) {
    const at = `events.${event.id}`;
    const format = FORMATS[event.format];
    if (format.discipline !== race.discipline) {
      report('error', at, `競技が違う：${format.label} は ${DISCIPLINES[format.discipline]}、大会は ${DISCIPLINES[race.discipline]}`);
    }
    const km = event.distanceKm;
    if (km !== undefined && format.km && (km < format.km[0] || km > format.km[1])) {
      report('error', `${at}.distanceKm`, `${format.label} の距離ではない：${km}km`);
    }
    if (km === undefined && !event.distanceText && !format.distance) report('warning', at, '距離が無い');
  }
  for (const id of race.series ?? []) {
    if (!race.events.some((e) => SERIES[id].formats.includes(e.format))) {
      report('error', 'series', `${SERIES[id].label} に当たる種目が無い`);
    }
  }
}

function checkEdition(edition: Edition, race: RaceRecord, today: Day, report: Report) {
  const at = `editions.${edition.year}`;
  const facts: [string, Fact<unknown> | undefined][] = [
    ['dates', edition.dates],
    ['place', edition.place],
    ['registration', edition.registration],
    ['fee', edition.fee],
  ];
  for (const [key, fact] of facts) if (fact) checkEvidence(`${at}.${key}`, fact, race, today, report);
  checkTopics(`${at}.facts`, edition.facts, race, today, report);
  if (edition.disruption) checkEvidence(`${at}.disruption`, { status: 'confirmed', ...edition.disruption }, race, today, report);

  for (const dates of valuesOf(edition.dates)) checkDates(`${at}.dates`, dates, edition, race, report);
  for (const { event } of valuesOf(edition.fee).flat()) {
    if (event && !race.events.some((e) => e.id === event)) report('error', `${at}.fee`, `無い種目：${event}`);
  }
  if (edition.registration && 'value' in edition.registration) {
    const checked = 'checkedOn' in edition.registration ? edition.registration.checkedOn : undefined;
    checkRegistration(`${at}.registration`, edition.registration.value, checked, edition, report);
    for (const event of Object.keys(edition.registration.value.byEvent ?? {})) {
      if (!race.events.some((e) => e.id === event)) report('error', `${at}.registration`, `無い種目：${event}`);
    }
  }
}

function checkDates(at: string, { start, end = start, byEvent = {} }: EditionDates, { year }: Edition, race: RaceRecord, report: Report) {
  if (Number(start.slice(0, 4)) !== year) report('error', at, `${year}年の開催なのに ${start} から`);
  if (end < start) report('error', at, `終わりが始まりより前：${start}〜${end}`);
  else if (daysBetween(parseDay(start)!, parseDay(end)!) > 14) report('warning', at, `2週間を超える開催：${start}〜${end}`);
  for (const [event, day] of Object.entries(byEvent)) {
    if (!race.events.some((e) => e.id === event)) report('error', at, `無い種目：${event}`);
    if (day < start || day > end) report('error', at, `${event} の日が期間の外：${day}`);
  }
  const apart = Math.abs(Number(start.slice(5, 7)) - race.month);
  if (Math.min(apart, 12 - apart) > 1) report('warning', at, `例年の${race.month}月から離れている：${start}`);
}

function checkRegistration(at: string, registration: Registration, checked: Day | undefined, edition: Edition, report: Report) {
  const { state, opensOn, closesOn } = registration;
  if (!state && !registration.methods && !opensOn && !closesOn) report('error', at, '中身が無い');
  if (opensOn && closesOn && closesOn < opensOn) report('error', at, `締切が開始より前：${opensOn}〜${closesOn}`);
  // Judged on the day it was read: it was already wrong then, whatever has happened since.
  if (checked && isOvertaken(registration, checked)) report('error', at, `確認した日（${checked}）の時点で、受付の日付と状態が合わない`);
  const taking = state === 'open' || state === 'not_yet';
  const days = editionDays(edition);
  if (taking && days && checked && days.end < checked) report('error', at, '開催が終わっているのに受付前・受付中');
  if (taking && edition.disruption?.kind === 'cancelled') report('error', at, '中止なのに受付前・受付中');
  if (days && closesOn && closesOn > days.end) report('warning', at, `締切が開催日より後：${closesOn}`);
}

const valuesOf = <T>(fact: Fact<T> | undefined): T[] =>
  !fact ? [] : fact.status === 'conflict' ? fact.claims.map((c) => c.value) : 'value' in fact ? [fact.value] : [];

function checkTopics(at: string, facts: TopicFacts | undefined, race: RaceRecord, today: Day, report: Report) {
  for (const [id, fact] of Object.entries(facts ?? {}) as [TopicId, Fact<Note[]>][]) {
    const { label, disciplines } = TOPICS[id];
    if (disciplines && !disciplines.includes(race.discipline)) {
      report('error', `${at}.${id}`, `${DISCIPLINES[race.discipline]} には無い項目：${label}`);
    }
    checkEvidence(`${at}.${id}`, fact, race, today, report);
    for (const event of valuesOf(fact).flat().flatMap((n) => n.for?.events ?? [])) {
      if (!race.events.some((e) => e.id === event)) report('error', `${at}.${id}`, `無い種目：${event}`);
    }
  }
}

/** Nobody can mark something as confirmed that an official page has not said. */
function checkEvidence(at: string, fact: Fact<unknown> | Check, race: RaceRecord, today: Day, report: Report) {
  if (fact.status === 'unverified') return;
  if (fact.status === 'conflict') return fact.claims.forEach((c) => checkDay(at, c.checkedOn, today, report));
  checkDay(at, (fact as Evidence).checkedOn, today, report);
  const kind = sourceKind((fact as Evidence).source, race);
  if (fact.status === 'reported' ? kind === 'official' : kind === 'third-party') {
    const advice =
      fact.status === 'reported'
        ? '公式ページが出典なのに reported。読んで確かめたなら confirmed に'
        : `公式でも公的機関でもない出典で ${fact.status} になっている。reported にするか、主催者のサイトなら officialHosts に足す`;
    report(fact.status === 'reported' ? 'warning' : 'error', at, `${advice}：${(fact as Evidence).source}`);
  }
}

function checkDay(at: string, day: Day, today: Day, report: Report) {
  if (day > today) report('error', at, `確認日が未来：${day}`);
}

/** Every address in a record, with the place it is at. */
export function urlsOf(race: RaceRecord): [string, string][] {
  const found: [string, string][] = [];
  const walk = (value: unknown, at: string) => {
    if (typeof value === 'string' && /^https?:\/\//.test(value)) found.push([at, value]);
    else if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${at}.${(v as Edition)?.year ?? i}`));
    else if (typeof value === 'object' && value) for (const [k, v] of Object.entries(value)) walk(v, at ? `${at}.${k}` : k);
  };
  walk(race, '');
  return found;
}

/* ---------- Races compared with each other ---------- */

/** Two entries that may be the same race. `certain`: the app could not tell them apart. */
export interface Twin {
  certain: boolean;
  reason: string;
}

/** Kept per record: comparing every pair of a thousand races worked the names out a million times. */
const names = new WeakMap<RaceRecord, Set<string>>();
function namesOf(race: RaceRecord): Set<string> {
  let found = names.get(race);
  if (!found) {
    found = new Set([race.name, race.nameJa, ...(race.formerNames ?? [])].map(nameKey).filter(Boolean));
    names.set(race, found);
  }
  return found;
}

/** Official pages that list every race of a series. Races without a page of their own share one. */
const RACE_LISTS = new Set(['https://hyrox.com/find-my-race/']);

export function findTwin(a: RaceRecord, b: RaceRecord): Twin | undefined {
  const other = namesOf(b);
  const shared = [...namesOf(a)].find((name) => other.has(name));
  if (shared) return { certain: true, reason: `同じ名前（${shared}）` };
  if (a.ended || b.ended || a.heldWith?.includes(b.id) || b.heldWith?.includes(a.id)) return undefined;
  const samePage = a.website === b.website && new URL(a.website).pathname !== '/' && !RACE_LISTS.has(a.website);
  if (samePage) return { certain: false, reason: `同じ公式ページ（${a.website}）` };
  const months = Math.abs(a.month - b.month);
  if (
    a.events[0].format === b.events[0].format &&
    Math.min(months, 12 - months) <= 1 &&
    greatCircleKm(a.place.coords, b.place.coords) < 40
  ) {
    return { certain: false, reason: '同じ種目・近い場所・近い時期' };
  }
  return undefined;
}

function checkTogether(races: RaceRecord[]): Problem[] {
  const problems: Problem[] = [];
  const byId = new Map(races.map((r) => [r.id, r]));
  races.forEach((race, i) => {
    const add = (level: Problem['level'], at: string, message: string) => problems.push({ level, race: race.id, at, message });
    const successor = race.ended?.successor;
    if (successor && !byId.has(successor)) add('error', 'ended.successor', `無い大会：${successor}`);
    else if (successor && byId.get(successor)!.ended) add('error', 'ended.successor', `${successor} も終了している`);
    for (const id of race.heldWith ?? []) {
      if (!byId.has(id)) add('error', 'heldWith', `無い大会：${id}`);
      else if (!byId.get(id)!.heldWith?.includes(race.id)) add('warning', 'heldWith', `${id} の側に ${race.id} が無い`);
    }
    for (const other of races.slice(i + 1)) {
      const twin = findTwin(race, other);
      if (twin) add(twin.certain ? 'error' : 'warning', 'id', `${other.id} と重複かもしれない：${twin.reason}`);
    }
  });
  return problems;
}

/* ---------- All files ---------- */

/** `files`: id taken from the file name → what the file holds. */
export function checkRaces(files: Map<string, unknown>, today: Day): { races: RaceRecord[]; problems: Problem[] } {
  const problems: Problem[] = [];
  const races: RaceRecord[] = [];
  for (const [id, file] of files) {
    const before = problems.length;
    const error = (at: string, message: string) => problems.push({ level: 'error', race: id, at, message });
    if (file instanceof Error) {
      error('', `JSONとして読めない：${file.message}`);
      continue;
    }
    checkShape(file, error);
    if (problems.length > before) continue;
    const race = file as RaceRecord;
    if (race.id !== id) error('id', `ファイル名（${id}）と違う：${race.id}`);
    races.push(race);
    problems.push(...checkRace(race, today));
  }
  return { races, problems: [...problems, ...checkTogether(races)] };
}
