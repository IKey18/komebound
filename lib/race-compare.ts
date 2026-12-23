import { countryDanger, raceDanger } from './danger';
import { plainDate } from './day';
import { CONDITION_KEYS, DETAIL_GROUPS, itemOn, readable } from './race-facts';
import { nextRaceDay, topicsFor } from './race-data/facts';
import { ContextItem, RaceContext, raceContext } from './race-data/context';
import { loadRaceRecord } from './race-data/load';
import { Day, TOPICS, TopicId } from './race-data/schema';
import { placeLabel } from './race-places';
import { ACTIVE_RACES, Race, RACES } from './races';
import { findRaceByName, isRaceItself, RaceTravel, raceTravel, typicalRaceDate } from './travel';
import { advisoryView, entryView, travelRecordOn } from './travel-facts';
import { findTravelRecord, TravelRecord } from './travel-data/context';
import { SPORT_LABELS } from './types';

/**
 * Two races side by side, from what is on file only. Nothing is ranked or summed up: a value is
 * shown as it was recorded, with its day and source, and what nobody has checked says so. An
 * empty cell would read as "none", so there are none.
 */

/** `text`: worked out or read from the short lists. `item`: a recorded fact with its evidence. */
export type Cell =
  | { kind: 'text'; text: string; note?: string; caution?: boolean; link?: { label: string; url: string } }
  | { kind: 'item'; item: ContextItem }
  /** The race is of a kind that does not have this, such as a swim in a marathon. */
  | { kind: 'na' }
  | { kind: 'unknown' };

export interface CompareRow {
  key: string;
  label: string;
  cells: [Cell, Cell];
}

export interface CompareGroup {
  id: string;
  title: string;
  rows: CompareRow[];
  /** Known for neither race: named in one line instead of a row each. */
  unchecked: string[];
}

export interface CompareSide {
  race: Race;
  travel: RaceTravel;
  facts?: RaceContext;
  /** Topics that apply to this kind of race. */
  topics: TopicId[];
  /** For a Japanese passport, from Japan, as it stands today for the race day. */
  rules?: TravelRecord;
}

/* ---------- Which races ---------- */

export type Resolved = { race: Race } | { problem: string };

/** `value` is a slug, or a name typed into the form. Undefined when nothing was asked for. */
export function resolveSide(value: string | undefined): Resolved | undefined {
  const asked = value?.trim().slice(0, 120);
  if (!asked) return undefined;
  const named = findRaceByName(asked);
  const race = RACES.find((r) => r.slug === asked) ?? (named && isRaceItself(named, asked) ? named : undefined);
  if (!race) return { problem: `「${asked}」は大会一覧に見つかりません。候補から選んでください。` };
  if (race.ended) return { problem: `${race.name}は開催を終了しているため、比べられません。` };
  if (!ACTIVE_RACES.includes(race)) return { problem: `${race.name}は、開催地の危険情報のため一覧に載せていません。` };
  return { race };
}

export const compareHref = (a: string, b?: string) => `/compare?a=${a}${b ? `&b=${b}` : ''}`;

/** Races one might weigh against this one: the same kind and distance first, then the nearest month. */
export function similarRaces(race: Race, count: number): Race[] {
  const months = (r: Race) => {
    const gap = Math.abs(r.month - race.month);
    return Math.min(gap, 12 - gap);
  };
  const other = (r: Race) => Number(r.distance !== race.distance);
  return ACTIVE_RACES.filter((r) => r.slug !== race.slug && r.sport === race.sport && !raceDanger(r))
    .sort((a, b) => other(a) - other(b) || months(a) - months(b))
    .slice(0, count);
}

export async function loadSide(race: Race, today: Day): Promise<CompareSide> {
  const [record, rules] = await Promise.all([
    loadRaceRecord(race.slug),
    findTravelRecord({ country: race.country, raceId: race.slug }, { passport: '日本', departureCountry: '日本' }, today),
  ]);
  return {
    race,
    // Like the race page: at a date in the race month, for that season's DST.
    travel: raceTravel(race, typicalRaceDate(race)),
    facts: record && raceContext(record, today),
    topics: record ? topicsFor(record) : [],
    rules: rules && travelRecordOn(rules, today, record && nextRaceDay(record, today)),
  };
}

/* ---------- The rows ---------- */

const UNKNOWN: Cell = { kind: 'unknown' };
const NA: Cell = { kind: 'na' };
const text = (value: string | undefined, more: Omit<Extract<Cell, { kind: 'text' }>, 'kind' | 'text'> = {}): Cell =>
  value ? { kind: 'text', text: value, ...more } : UNKNOWN;

function factCell({ facts, topics }: CompareSide, key: string, today: Day): Cell {
  const item = facts?.items.find((i) => i.key === key);
  if (item && item.trust !== 'unknown') return { kind: 'item', item: readable(itemOn(item, today)) };
  // Marked as the year before by its own reason.
  const before = facts?.reference?.items.find((i) => i.key === key);
  if (before) return { kind: 'item', item: readable(before) };
  return key in TOPICS && facts && !topics.includes(key as TopicId) ? NA : UNKNOWN;
}

const isHome = ({ race }: CompareSide) => race.country === 'Japan';

const TRAVEL_ROWS: { key: string; label: string; cell: (side: CompareSide, today: Day) => Cell }[] = [
  {
    key: 'offset',
    label: '時差',
    cell: ({ travel: { jetLag } }) => {
      if (!jetLag) return UNKNOWN;
      const { offsetHours: hours } = jetLag;
      return text(hours === 0 ? 'なし' : `日本より${Math.abs(hours)}時間${hours > 0 ? '進んでいる' : '遅い'}`);
    },
  },
  {
    key: 'flight',
    label: '直行便換算',
    cell: (side) => (isHome(side) ? text('国内開催') : text(side.travel.flightHours === undefined ? undefined : `約${side.travel.flightHours}時間`)),
  },
  { key: 'arrival', label: '推奨現地入り', cell: ({ travel }) => text(`レースの${travel.arrivalDays}日前`) },
  {
    key: 'entry',
    label: '入国（日本国籍）',
    cell: (side) => {
      if (isHome(side)) return NA;
      const entry = side.rules && entryView(side.rules);
      return entry ? text(entry.text, { note: entry.basis, caution: entry.unverified, link: entry.link }) : UNKNOWN;
    },
  },
  {
    key: 'currency',
    label: '通貨',
    cell: ({ travel: { country } }) =>
      text(country?.currency && `${country.currency.nameJa}（${country.currency.code}）`, {
        note: country?.unsourced.includes('currency') ? '出典未確認' : undefined,
      }),
  },
  {
    key: 'advisory',
    label: '外務省の危険情報',
    cell: (side, today) => {
      if (isHome(side)) return NA;
      if (side.rules?.advisory) {
        const { title, basis, caution, source } = advisoryView(side.rules.advisory, today);
        return text(title, { note: basis, caution, link: { label: '外務省のページ', url: source } });
      }
      const danger = raceDanger(side.race) ?? countryDanger(side.race.country);
      return danger
        ? text(`レベル${danger.level}`, { note: `${plainDate(danger.checkedOn)}に確認`, caution: true, link: { label: '外務省のページ', url: danger.source } })
        : UNKNOWN;
    },
  },
];

const FACT_LABELS: Record<string, string> = { dates: '開催日', registration: 'エントリー', fee: '参加費' };
const factLabel = (key: string) => FACT_LABELS[key] ?? TOPICS[key as TopicId].label;

export function compareRaces(sides: [CompareSide, CompareSide], today: Day): CompareGroup[] {
  const [a, b] = sides;
  const pair = (cell: (side: CompareSide) => Cell): [Cell, Cell] => [cell(a), cell(b)];
  const facts = (keys: readonly string[]): CompareRow[] =>
    keys.map((key) => ({ key, label: factLabel(key), cells: pair((side) => factCell(side, key, today)) }));

  const groups: Omit<CompareGroup, 'unchecked'>[] = [
    {
      id: 'race',
      title: '大会',
      rows: [
        { key: 'place', label: '開催地', cells: pair(({ race }) => text(placeLabel(race))) },
        {
          key: 'distance',
          label: '種目・距離',
          cells: pair(({ race }) => text([SPORT_LABELS[race.sport], race.distance].filter(Boolean).join(' '))),
        },
        { key: 'month', label: '例年の開催月', cells: pair(({ race }) => text(`${race.month}月`)) },
        ...facts(DETAIL_GROUPS.basics.keys),
      ],
    },
    {
      id: 'travel',
      title: '日本からの遠征',
      rows: TRAVEL_ROWS.map(({ key, label, cell }) => ({ key, label, cells: pair((side) => cell(side, today)) })),
    },
    ...(['course', 'stay', 'flow'] as const).map((id) => ({
      id,
      title: DETAIL_GROUPS[id].title,
      rows: facts(DETAIL_GROUPS[id].keys),
    })),
    { id: 'conditions', title: '参加条件', rows: facts(CONDITION_KEYS) },
  ];

  const known = ({ kind }: Cell) => kind === 'text' || kind === 'item';
  return groups.map((group) => ({
    ...group,
    rows: group.rows.filter((row) => row.cells.some(known)),
    unchecked: group.rows
      .filter((row) => !row.cells.some(known) && row.cells.some((cell) => cell.kind === 'unknown'))
      .map((row) => row.label),
  }));
}
