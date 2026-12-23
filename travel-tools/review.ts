import { groupOfRule, isPageOld, isTravelStale, lastTravelDay, TravelGroup } from '../lib/travel-data/facts';
import { Fact, PRACTICAL, Rule, RULE_TOPICS } from '../lib/travel-data/schema';
import type { TravelData } from './files';
import { daysUntil } from './rules';

/** What to look at next, most urgent first. Nothing here opens a page. */

export const REASONS = {
  expired: '期限が切れた決まり。延長されたか、終わったかを確かめて直す',
  ending: '90日以内に終わる決まり',
  starting: '60日以内に始まる決まり。始まり方が変わっていないか確かめる',
  overdue: '確認期限を過ぎた',
  noVisa: 'ビザの条件が分からない国・地域',
  oldPage: '参照したページ自体の更新が2年より前。相手国の公式で確かめる',
  unclear: '危険情報の地域に、開催地が当たるかはっきりしない',
  reported: '第三者の情報しか無い',
  soon: '30日以内に確認期限が来る',
  unsourced: '出典の無い値（以前から使っているもの）',
} as const;
export type Reason = keyof typeof REASONS;

export interface ReviewItem {
  reason: Reason;
  place: string;
  what: string;
  /** Missing for what has no source yet. */
  url?: string;
  checkedOn?: string;
}

const BASIC_LABELS: Record<string, string> = {
  currency: '通貨', languages: '言語', power: '電源', emergency: '緊急通報', driving: '通行方向', tipping: 'チップ', water: '水道水',
};

export function reviewTravel({ places, areas, security }: TravelData, today: string): ReviewItem[] {
  const items: ReviewItem[] = [];
  const age = (place: string, what: string, group: TravelGroup, { source: url, checkedOn }: { source?: string; checkedOn?: string }) => {
    if (!checkedOn) return;
    if (isTravelStale(checkedOn, group, today)) items.push({ reason: 'overdue', place, what, url, checkedOn });
    else if (daysUntil(today, lastTravelDay(checkedOn, group)) <= 30 && group !== 'pending' && group !== 'advisory') {
      items.push({ reason: 'soon', place, what, url, checkedOn });
    }
  };
  const rule = (place: string, r: Rule) => {
    const what = `${RULE_TOPICS[r.topic].label}：${r.short}`;
    const base = { place, what, url: r.source, checkedOn: r.checkedOn };
    if (r.until && r.until < today) items.push({ ...base, reason: 'expired' });
    else if (r.until && daysUntil(today, r.until) <= 90) items.push({ ...base, reason: 'ending' });
    if (r.from && r.from > today && daysUntil(today, r.from) <= 60) items.push({ ...base, reason: 'starting' });
    if (r.status === 'reported') items.push({ ...base, reason: 'reported' });
    if (r.status === 'unverified') items.push({ ...base, reason: 'unsourced' });
    if (isPageOld(r, today)) items.push({ ...base, reason: 'oldPage' });
    age(place, what, groupOfRule(r), r);
  };

  for (const place of places) {
    for (const r of place.rules) rule(place.nameJa, r);
    for (const [key, fact] of Object.entries({ ...place.basics, ...place.practical }) as [string, Fact<unknown>][]) {
      const what = BASIC_LABELS[key] ?? key;
      if (fact.status === 'unverified') items.push({ reason: 'unsourced', place: place.nameJa, what });
      else if (fact.status !== 'conflict') age(place.nameJa, what, Object.hasOwn(PRACTICAL, key) ? 'practical' : 'basics', fact);
    }
    const visa = [...place.rules, ...(place.areas ?? []).flatMap((id) => areas[id].rules)].some((r) => r.topic === 'visa');
    if (!visa && place.country !== 'Japan' && place.country !== 'Antarctica') items.push({ reason: 'noVisa', place: place.nameJa, what: '日本国籍のビザの条件' });
    const { advisory } = place;
    if (!advisory) continue;
    age(place.nameJa, '危険情報', 'advisory', advisory);
    for (const [id, race] of Object.entries(advisory.races ?? {})) {
      if (race.basis === 'unclear') items.push({ reason: 'unclear', place: place.nameJa, what: `${id}（${race.area}）`, url: advisory.source, checkedOn: advisory.checkedOn });
    }
  }
  for (const area of Object.values(areas)) for (const r of area.rules) rule(area.nameJa, r);
  for (const { nameJa, rules } of Object.values(security)) for (const r of rules) rule(`${nameJa}の空港`, r);

  const order = Object.keys(REASONS);
  return items.sort((a, b) => order.indexOf(a.reason) - order.indexOf(b.reason) || a.place.localeCompare(b.place, 'ja'));
}
