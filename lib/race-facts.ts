import { longDate, parseDay, plainDate } from './day';
import type { ContextItem, RaceContext } from './race-data/context';
import type { Day } from './race-data/schema';
import type { RaceIssue } from './race-check';
import type { Briefing, RaceMeta, RegistrationStatus } from './types';

/**
 * What the plan page takes from the race database instead of from the generated text. The
 * record is the one stored with the plan when it was made (Briefing.raceRecord), so a shared
 * plan never takes on facts that came after it; only their age is worked out again on the day
 * the page is opened. No React and no model calls.
 *
 * The record is never overruled by the search. Where the two disagree, the record's value is
 * used and the reader is told what the search found, to settle on the official site.
 */

/** The item as it stands on `today`: a confirmed fact past its last valid day is one to check again. */
export function itemOn(item: ContextItem, today: Day): ContextItem {
  if (!item.validThrough || today <= item.validThrough) return item;
  if (item.trust !== 'confirmed' && item.trust !== 'none') return item;
  return { ...item, trust: 'verify', reason: item.expiry ?? '確認から日が経っている' };
}

export function recordItem(record: RaceContext | undefined, key: string, today: Day): ContextItem | undefined {
  const item = record?.items.find((i) => i.key === key);
  return item && itemOn(item, today);
}

/**
 * What decides whether someone may start or finish, in the order they would check it. Kept
 * apart from the entry rules of the country (visa), which are another matter.
 */
export const CONDITION_KEYS = ['qualification', 'licence', 'medical', 'documents', 'kit', 'cutoff'] as const;

/** The conditions the record has anything on, "not checked" ones included. None for an ended race. */
export function startConditions(record: RaceContext | undefined, today: Day): ContextItem[] {
  if (!record || record.ended) return [];
  return CONDITION_KEYS.flatMap((key) => {
    const item = recordItem(record, key, today);
    return item ? [item] : [];
  });
}

/**
 * What to put on the page one by one, and what to only name. A long row of "not checked" hides
 * the few conditions that are known, so an unknown one gets a row only where the race is of a
 * kind that usually asks for it.
 */
export function splitConditions(items: ContextItem[]): { shown: ContextItem[]; unchecked: ContextItem[] } {
  const named = (item: ContextItem) => item.trust === 'unknown' && !item.likely;
  return { shown: items.filter((item) => !named(item)), unchecked: items.filter(named) };
}

/** What helps to choose and prepare for a race, apart from the conditions for starting. */
export const DETAIL_GROUPS = {
  basics: { title: '開催とエントリー', keys: ['dates', 'registration', 'fee'] },
  stay: { title: '移動と宿泊', keys: ['airports', 'access', 'stay', 'rental'] },
  flow: { title: '受付からフィニッシュまで', keys: ['checkIn', 'startFinish', 'transition', 'bags'] },
  course: { title: 'コースと補給', keys: ['course', 'climate', 'waterTemp', 'wetsuit', 'equipment', 'aid'] },
} as const;
export type DetailGroupId = keyof typeof DETAIL_GROUPS;
export interface DetailGroup {
  id: DetailGroupId;
  title: string;
  items: ContextItem[];
}

export const readable = (item: ContextItem): ContextItem => ({
  ...item,
  text: readableDays(item.text),
  ...(item.lines && { lines: item.lines.map(readableDays) }),
});

/**
 * For the race page and the plan, without a model call. Of the unknown ones, only the date and
 * the entry are worth a row.
 */
export function raceDetails(record: RaceContext, ids = Object.keys(DETAIL_GROUPS) as DetailGroupId[]): DetailGroup[] {
  return ids.flatMap((id) => {
    const { title, keys } = DETAIL_GROUPS[id];
    const items = keys.flatMap((key) => {
      const item = record.items.find((i) => i.key === key);
      if (!item || (item.trust === 'unknown' && key !== 'dates' && key !== 'registration')) return [];
      return [readable(item)];
    });
    return items.length > 0 ? [{ id, title, items }] : [];
  });
}

/** What the edition before did, where this one has not said yet. */
export const raceReference = (record: RaceContext | undefined) =>
  record?.reference && { year: record.reference.year, items: record.reference.items.map(readable) };

/** What somebody has to know in the race week. Without all of them the guide is still to be read. */
const RACE_WEEK_KEYS = ['checkIn', 'startFinish', 'bags', 'aid'];
export const raceWeekKnown = (record: RaceContext | undefined): boolean =>
  RACE_WEEK_KEYS.every((key) => record?.items.some((item) => item.key === key && item.trust !== 'unknown'));

/** 2027-05-09 → 2027年5月9日(日) */
const readableDays = (text: string) => text.replace(/\d{4}-\d{2}-\d{2}/g, day);

/** Words for a status in a sentence. The page's own labels are longer. */
export const STATUS_WORDS: Record<RegistrationStatus, string> = {
  open: '受付中',
  not_yet: '受付開始前',
  closed: '受付終了',
  completed: '終了',
  unknown: '未確認',
};

const day = (value: Day) => {
  const date = parseDay(value);
  return date ? longDate(date) : value;
};

export interface ResolvedRace {
  /** raceMeta, with the record's confirmed date and entry in place of what the search found. */
  meta?: RaceMeta;
  /**
   * record: the day shown is the record's, read on the official page.
   * conflict: the search found another day; the record's is shown, to be checked.
   * search: the record has nothing settled, so the day is what the search found.
   */
  date: 'record' | 'conflict' | 'search';
  /** The record's entry item, whatever its trust, for the page to show next to the status. */
  entry?: ContextItem;
  /** The entry status shown is the record's. */
  entryFromRecord: boolean;
  issues: RaceIssue[];
}

export function resolveRace(briefing: Briefing, today: Day): ResolvedRace {
  const searched = briefing.raceMeta;
  const record = briefing.raceRecord;
  if (!record || record.ended) return { meta: searched, date: 'search', entryFromRecord: false, issues: [] };

  const issues: RaceIssue[] = [];
  let meta = searched;
  const change = (fields: Partial<RaceMeta>) => {
    meta = { registrationStatus: 'unknown', ...meta, ...fields };
  };

  let date: ResolvedRace['date'] = 'search';
  const dates = recordItem(record, 'dates', today);
  const span = record.values?.dates;
  const found = searched?.raceDate;
  if (dates?.trust === 'confirmed' && span) {
    // A day inside the race week is the search naming one event of it: the same race.
    if (found && span.start <= found && found <= span.end) {
      date = 'record';
    } else {
      date = found ? 'conflict' : 'record';
      change({ raceDate: span.main, raceDateSource: dates.source, lastRaceDate: undefined });
      if (found) {
        issues.push({
          kind: 'date',
          title: '開催日の情報が一致していません',
          text: `公式サイトで確認した開催日は${day(span.main)}（${plainDate(dates.checkedOn!)}時点）、プランを作ったときの検索では${day(found)}でした。日程の逆算には確認済みの日付を使っています。最新の日程を公式サイトで確認してください。`,
        });
      }
    }
  } else if (dates?.trust === 'none' && found) {
    // Not announced when it was checked: the search may have found the announcement, or guessed.
    issues.push({
      kind: 'date',
      title: '開催日が新しく見つかっています',
      text: `${plainDate(dates.checkedOn!)}時点では公式に未発表でしたが、プランを作ったときの検索では${day(found)}が見つかりました。発表されたかどうかを公式サイトで確認してください。`,
    });
  }

  const entry = recordItem(record, 'registration', today);
  const value = record.values?.entry;
  let entryFromRecord = false;
  if (entry?.trust === 'confirmed' && value && value.status !== 'unknown') {
    entryFromRecord = true;
    const said = searched?.registrationStatus;
    if (said && said !== 'unknown' && said !== value.status) {
      issues.push({
        kind: 'entry',
        title: 'エントリー状況の情報が一致していません',
        text: `公式サイトで確認したエントリー状況は「${STATUS_WORDS[value.status]}」（${plainDate(entry.checkedOn!)}時点）、プランを作ったときの検索では「${STATUS_WORDS[said]}」でした。公式サイトで確認してください。`,
      });
    }
    change({
      registrationStatus: value.status,
      registrationDeadline: value.closesOn ?? (said === value.status ? searched?.registrationDeadline : undefined),
    });
  }

  return { meta, date, entry, entryFromRecord, issues };
}

/** Pages of the edition worth opening, best first, without repeats. */
export function recordPages(record: RaceContext | undefined): { label: string; url: string }[] {
  if (!record || record.ended) return [];
  const pages = record.edition?.pages ?? {};
  const all = [
    { label: 'エントリーページ', url: pages.entry },
    { label: 'アスリートガイド', url: pages.guide },
  ];
  return all.filter((page): page is { label: string; url: string } => Boolean(page.url));
}
