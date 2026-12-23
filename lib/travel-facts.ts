import { plainDate } from './day';
import { LEVEL_WORDS } from './danger';
import type { JapaneseEntry } from './countries';
import { itemOn } from './race-facts';
import { safeHttpUrl } from './safe-url';
import { isPublicBody } from './source-kind';
import type { AdvisoryRecord, TravelItem, TravelRecord } from './travel-data/context';
import { inForce, isTravelStale } from './travel-data/facts';
import type { Day } from './race-data/schema';

/**
 * What the pages take from the travel data instead of from the generated text. Like the race
 * record, it is the copy stored with the plan: a shared plan never takes on rules that came
 * later, and never those of another passport. Their age, and whether they hold on the day of
 * the trip, are worked out when the page is opened. No React and no model calls.
 */

/** `notYet`: it starts only after the trip. */
export type AgedItem = TravelItem & { notYet?: boolean };

/** `tripDay`: the traveller's date or the race day. Without it, today. */
export function travelItemOn(item: TravelItem, today: Day, tripDay?: Day): AgedItem {
  const aged = itemOn(item, today) as TravelItem;
  const when = tripDay && tripDay > today ? tripDay : today;
  if (aged.trust !== 'confirmed' && aged.trust !== 'none') return aged;
  const state = inForce(aged, when);
  if (state === 'over') return { ...aged, trust: 'verify', reason: `渡航の時期には期限（${plainDate(aged.until!)}）が過ぎている` };
  if (state === 'before') return { ...aged, notYet: true, trust: 'verify', reason: `${plainDate(aged.from!)}に始まる決まり。渡航の時期にはまだ始まっていない` };
  return aged;
}

const agedList = (items: TravelItem[], today: Day, tripDay?: Day) => items.map((i) => travelItemOn(i, today, tripDay));

/** The whole record as it stands today for a trip on `tripDay`. */
export function travelRecordOn(record: TravelRecord, today: Day, tripDay?: Day): TravelRecord {
  return {
    ...record,
    entry: agedList(record.entry, today, tripDay),
    customs: agedList(record.customs, today, tripDay),
    security: record.security.map((s) => ({ ...s, items: agedList(s.items, today, tripDay) })),
    ...(record.practical && { practical: record.practical.map((item) => itemOn(item, today)) }),
    transit: record.transit.map((t) => ({ ...t, items: agedList(t.items, today, tripDay) })),
  };
}

export interface EntryView {
  text: string;
  /** For the preparation timeline. */
  action?: string;
  unverified: boolean;
  basis: string;
  link?: { label: string; url: string };
}

/** "Official" is said of public bodies only. */
function linkTo(url: string | undefined): EntryView['link'] {
  const safe = safeHttpUrl(url);
  if (!safe) return undefined;
  return { label: isPublicBody(new URL(safe).hostname.replace(/^www\./, '')) ? '公的機関のサイトで確認' : '出典を見る', url: safe };
}

const SUMMARY_TOPICS = ['visa', 'authorisation', 'arrivalCard', 'passport', 'documents'];

/** The entry rules in one paragraph. Undefined when it is not known whether a visa is needed. */
export function entryView(record: TravelRecord): EntryView | undefined {
  const items = record.entry.filter((i: AgedItem) => !i.notYet && SUMMARY_TOPICS.includes(i.topic) && i.trust !== 'none' && i.trust !== 'unknown');
  const about = items.find((i) => i.topic === 'visa');
  if (!about) return undefined;
  const dates = items.flatMap((i) => i.checkedOn ?? []).sort();
  const doubt = items.find((i) => i.trust === 'verify');
  const actions = items.filter((i) => i.action && i.topic !== 'passport').map((i) => i.action);
  return {
    text: `${items.map((i) => i.short).join('。')}。`,
    action: actions.join('、') || 'パスポートの残存期間を確かめる',
    unverified: doubt !== undefined,
    basis: doubt ? `${doubt.label}：${doubt.reason}` : `${plainDate(dates[0])}に公的機関のページで確認`,
    link: linkTo(items.find((i) => i.topic === 'authorisation' && i.apply)?.apply ?? about.source),
  };
}

/** The same from the short index, for a plan made before the travel data was stored with it. */
export function indexEntryView(entry: JapaneseEntry, today: Day): EntryView {
  const over = entry.until !== undefined && today > entry.until;
  const unverified = Boolean(entry.doubtful) || over || isTravelStale(entry.checkedOn, 'entry', today);
  return {
    text: `${entry.summary}。`,
    action: entry.action,
    unverified,
    basis: `${plainDate(entry.checkedOn)}時点の情報${unverified ? '。確かめ直しが必要' : ''}`,
    link: linkTo(entry.url),
  };
}

export interface AdvisoryView {
  title: string;
  text: string;
  /** Not known, out of date, or level 2 and up. */
  caution: boolean;
  source: string;
  basis: string;
}

/** States what the ministry says about the host town, and says so when nobody has matched the town. */
export function advisoryView(advisory: AdvisoryRecord, today: Day): AdvisoryView {
  const { place, areas, source, checkedOn, validThrough, issuedOn } = advisory;
  const old = today > validThrough;
  const basis = [`${plainDate(checkedOn)}に確認`, issuedOn && `${plainDate(issuedOn)}発表`, old && '日が経っているため、いまの情報を確かめてください']
    .filter(Boolean)
    .join('。');
  const common = { source, basis };
  if (!place || place.basis === 'unclear') {
    const list = areas.map((a) => `レベル${a.level}：${a.area}`).join(' ／ ');
    return {
      ...common,
      title: '開催地のレベルは確認できていません',
      text: `${place?.note ?? '国の中で、地域によってレベルが違います。'}${list ? ` 出ている情報：${list}` : ''}`,
      caution: true,
    };
  }
  if (place.level === 0) {
    return { ...common, title: '開催地に危険情報は出ていません', text: place.note ?? '「安全」という意味ではありません。スポット情報なども確認してください。', caution: old };
  }
  return {
    ...common,
    title: `開催地はレベル${place.level}「${LEVEL_WORDS[place.level]}」`,
    text: `対象の地域：${place.area}。${place.note ?? ''}`,
    caution: old || place.level >= 2,
  };
}
