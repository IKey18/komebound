import { ACTIVE_RACES, Race, RACES, defaultDistance } from './races';
import { countryLabel, PLACE_JA } from './race-places';
import { isSport, Sport, SPORT_LABELS } from './types';

/** Filtering, sorting and URL state of the race directory. No React, so it can be unit tested. */

export const REGIONS = {
  asia: 'アジア',
  oceania: 'オセアニア',
  europe: 'ヨーロッパ',
  americas: '北米・中南米',
  africa: 'アフリカ',
} as const;
export type Region = keyof typeof REGIONS;

const REGION_COUNTRIES: Record<Region, string[]> = {
  asia: ['Japan', 'South Korea', 'Taiwan', 'Hong Kong', 'Philippines', 'Vietnam', 'Malaysia', 'Singapore'],
  oceania: ['Australia', 'New Zealand'],
  europe: [
    'France', 'Spain', 'Germany', 'Italy', 'Austria', 'Portugal', 'Denmark', 'Sweden', 'Estonia',
    'Netherlands', 'Switzerland', 'UK',
  ],
  americas: ['USA', 'Mexico', 'Brazil'],
  africa: ['South Africa'],
};

export function regionOf(race: Race): Region | undefined {
  return (Object.keys(REGION_COUNTRIES) as Region[]).find((r) => REGION_COUNTRIES[r].includes(race.country));
}

export const SORTS = {
  soon: '開催が近い順',
  near: '日本から近い順',
  month: '1月から順',
} as const;
export type Sort = keyof typeof SORTS;

export interface RaceQuery {
  q: string;
  /** Empty list = no restriction. Several values in one group mean "any of these". */
  sports: Sport[];
  months: number[];
  regions: Region[];
  sort: Sort;
  view: 'list' | 'map';
}

export const EMPTY_QUERY: RaceQuery = { q: '', sports: [], months: [], regions: [], sort: 'soon', view: 'list' };

export type FilterGroup = 'sports' | 'months' | 'regions';

/* ---------- Text search ---------- */

/** Other ways people write a country. Japanese names come from lib/countries.ts. */
const COUNTRY_ALIASES: Record<string, string> = {
  USA: '米国 United States America',
  UK: '英国 イングランド United Kingdom England',
  'South Korea': '大韓民国',
  'South Africa': '南ア',
};

/** Same key for ベルリン / べるりん / ﾍﾞﾙﾘﾝ, Côte / cote, ヴィシー / ビシー; ignores spaces and dots. */
export function searchKey(text: string): string {
  return text
    .normalize('NFKC')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
    .replace(/ヴァ/g, 'バ')
    .replace(/ヴィ/g, 'ビ')
    .replace(/ヴェ/g, 'ベ')
    .replace(/ヴォ/g, 'ボ')
    .replace(/ヴ/g, 'ブ')
    .replace(/[\s・･=＝\-–—.,'’()（）]/g, '');
}

const haystacks = new Map<string, string[]>();
function haystack(race: Race): string[] {
  let fields = haystacks.get(race.slug);
  if (!fields) {
    const region = regionOf(race);
    fields = [
      race.name,
      race.nameJa,
      race.formerName ?? '',
      race.country,
      countryLabel(race),
      COUNTRY_ALIASES[race.country] ?? '',
      race.city,
      PLACE_JA[race.slug] ?? '',
      SPORT_LABELS[race.sport],
      region ? REGIONS[region] : '',
    ].map(searchKey);
    haystacks.set(race.slug, fields);
  }
  return fields;
}

/** Every word has to appear somewhere in the race's name, place, sport or region. */
export function matchesText(race: Race, q: string): boolean {
  const words = q.normalize('NFKC').split(/\s+/).map(searchKey).filter(Boolean);
  const fields = haystack(race);
  return words.every((word) => fields.some((f) => f.includes(word)));
}

/** Races that are no longer held but match what was typed, to say so instead of "not found". */
export function endedMatches(q: string): Race[] {
  return q.trim() ? RACES.filter((race) => race.ended && matchesText(race, q)) : [];
}

/* ---------- Filters ---------- */

function matches(race: Race, query: RaceQuery, except?: FilterGroup | 'q'): boolean {
  if (except !== 'sports' && query.sports.length && !query.sports.includes(race.sport)) return false;
  if (except !== 'months' && query.months.length && !query.months.includes(race.month)) return false;
  if (except !== 'regions' && query.regions.length) {
    const region = regionOf(race);
    if (!region || !query.regions.includes(region)) return false;
  }
  return except === 'q' || matchesText(race, query.q);
}

/** Months to wait for a race in `month`. After mid-month, this month's races count as over. */
export function monthsUntil(month: number, now: Date): number {
  const [current, day] = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric' })
    .format(now)
    .split('/')
    .map(Number);
  return month === current && day > 15 ? 12 : (month - current + 12) % 12;
}

export function searchRaces(query: RaceQuery, now: Date, flightHours: (race: Race) => number): Race[] {
  const found = ACTIVE_RACES.filter((r) => matches(r, query));
  if (query.sort === 'near') return found.sort((a, b) => flightHours(a) - flightHours(b));
  if (query.sort === 'month') return found.sort((a, b) => a.month - b.month);
  const wait = new Map(found.map((r) => [r, monthsUntil(r.month, now)]));
  return found.sort((a, b) => wait.get(a)! - wait.get(b)!);
}

/** How many races each option would give, with the other groups' filters kept. */
export function countOptions(query: RaceQuery) {
  const sports: Partial<Record<Sport, number>> = {};
  const months: Record<number, number> = {};
  const regions: Partial<Record<Region, number>> = {};
  for (const race of ACTIVE_RACES) {
    if (matches(race, query, 'sports')) sports[race.sport] = (sports[race.sport] ?? 0) + 1;
    if (matches(race, query, 'months')) months[race.month] = (months[race.month] ?? 0) + 1;
    const region = regionOf(race);
    if (region && matches(race, query, 'regions')) regions[region] = (regions[region] ?? 0) + 1;
  }
  return { sports, months, regions };
}

export interface ActiveFilter {
  key: string;
  label: string;
  without: RaceQuery;
}

/** One entry per applied condition, with the query that results from dropping it. */
export function activeFilters(query: RaceQuery): ActiveFilter[] {
  return [
    ...(query.q.trim() ? [{ key: 'q', label: `「${query.q.trim()}」`, without: { ...query, q: '' } }] : []),
    ...query.sports.map((s) => ({
      key: s,
      label: SPORT_LABELS[s],
      without: { ...query, sports: query.sports.filter((x) => x !== s) },
    })),
    ...query.regions.map((r) => ({
      key: r,
      label: REGIONS[r],
      without: { ...query, regions: query.regions.filter((x) => x !== r) },
    })),
    ...query.months.map((m) => ({
      key: `m${m}`,
      label: `${m}月`,
      without: { ...query, months: query.months.filter((x) => x !== m) },
    })),
  ];
}

export interface Relaxation {
  key: string;
  label: string;
  count: number;
  query: RaceQuery;
}

/** For an empty result: which single kind of condition to drop, and what that would find. */
export function relaxations(query: RaceQuery): Relaxation[] {
  const count = (q: RaceQuery) => ACTIVE_RACES.filter((r) => matches(r, q)).length;
  const options: Omit<Relaxation, 'count'>[] = [
    { key: 'months', label: '開催月', query: { ...query, months: [] } },
    { key: 'regions', label: '地域', query: { ...query, regions: [] } },
    { key: 'sports', label: '種目', query: { ...query, sports: [] } },
    { key: 'q', label: 'キーワード', query: { ...query, q: '' } },
  ];
  return options.map((o) => ({ ...o, count: count(o.query) })).filter((o) => o.count > 0);
}

/* ---------- URL ---------- */

const list = (value: string | null) => [...new Set((value ?? '').split(',').filter(Boolean))];

/** Unknown values are dropped, so an old or edited link still opens the list. */
export function parseQuery(params: URLSearchParams): RaceQuery {
  const sort = params.get('sort');
  return {
    q: (params.get('q') ?? '').slice(0, 100),
    sports: list(params.get('sport')).filter((s): s is Sport => isSport(s) && s !== 'other'),
    months: list(params.get('month')).map(Number).filter((m) => Number.isInteger(m) && m >= 1 && m <= 12),
    regions: list(params.get('region')).filter((r): r is Region => Object.hasOwn(REGIONS, r)),
    sort: sort && Object.hasOwn(SORTS, sort) ? (sort as Sort) : 'soon',
    view: params.get('view') === 'map' ? 'map' : 'list',
  };
}

export function toQueryString(query: RaceQuery): string {
  const params: [string, string][] = [];
  if (query.q.trim()) params.push(['q', query.q.trim()]);
  if (query.sports.length) params.push(['sport', query.sports.join(',')]);
  if (query.regions.length) params.push(['region', query.regions.join(',')]);
  if (query.months.length) params.push(['month', query.months.join(',')]);
  if (query.sort !== 'soon') params.push(['sort', query.sort]);
  if (query.view !== 'list') params.push(['view', query.view]);
  return params.map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%2C/g, ',')}`).join('&');
}

/* ---------- Display ---------- */

/** The stored distance in Japanese wording: 171km · D+10,000m → 171km・累積標高10,000m. */
export function distanceLabel(race: Race): string {
  if (race.distance) return race.distance.replace(/\s*·\s*D\+/, '・累積標高');
  if (race.sport === 'triathlon') return '226km';
  if (race.sport === 'hyrox') return '1km×8本＋8種目';
  if (race.sport === 'ultramarathon') return '';
  return defaultDistance(race.sport);
}

export const BADGE_LABELS: Record<string, string> = {
  WC: '世界選手権',
  EC: '欧州選手権',
  APC: 'アジア太平洋選手権',
  WMM: 'ワールドマラソンメジャーズ',
};
