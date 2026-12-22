import {
  checkedOn,
  editionDays,
  editionState,
  FactGroup,
  groupOf,
  isOvertaken,
  nextEdition,
  topicsFor,
} from '../lib/race-data/facts';
import { Check, Day, Fact, RaceRecord, TOPICS } from '../lib/race-data/schema';
import { countryInfo, countryNameJa } from '../lib/countries';
import { daysUntil, entryOf, interval, isDue, isPopular } from './schedule';

/**
 * What a person should look up next, most pressing first. Only the next edition counts: what
 * is recorded about past years may stay as it is. How often a fact is due: schedule.ts.
 */

export const REASONS = {
  conflict: '情報源が食い違っている',
  overtaken: '受付の日付を過ぎた',
  disrupted: '延期になったまま、新しい日程が無い',
  stale: '確認から日が経った',
  noEdition: '次の開催年の情報が無い',
  noDate: '開催日を確認していない',
  noEntry: 'エントリー状況を確認していない',
  thirdParty: '第三者の情報しか無い',
  unverified: '出典が無い',
  noRules: '参加条件を確認していない',
  noCountry: '国の渡航情報が無い',
} as const;
export type Reason = keyof typeof REASONS;

export interface ReviewItem {
  race: string;
  reason: Reason;
  /** The field, in words. */
  what: string;
  /** Where to look. */
  url: string;
  checkedOn?: Day;
  /** First day of the next edition, when known. */
  raceDay?: Day;
  /** Higher is more pressing. Compares items of different reasons. */
  score: number;
}

const ORDER = Object.keys(REASONS) as Reason[];

/** What a wrong or missing answer costs the reader. */
const WEIGHT: Record<Reason, number> = {
  conflict: 60,
  overtaken: 60,
  disrupted: 50,
  noDate: 35,
  noEdition: 30,
  thirdParty: 25,
  stale: 20,
  unverified: 20,
  noEntry: 20,
  noRules: 15,
  noCountry: 10,
};

/** Near races first: that is when entries and flights are decided. */
function urgency(raceDay: Day | undefined, today: Day): number {
  if (!raceDay) return 10;
  const days = daysUntil(raceDay, today);
  return days <= 60 ? 40 : days <= 120 ? 30 : days <= 180 ? 20 : days <= 270 ? 10 : 0;
}

export function review(races: RaceRecord[], today: Day): ReviewItem[] {
  const active = races.filter((race) => !race.ended);
  return [...active.flatMap((race) => reviewRace(race, today)), ...reviewCountries(active)]
    .sort(
      (a, b) =>
        ORDER.indexOf(a.reason) - ORDER.indexOf(b.reason) ||
        (a.raceDay ?? '9').localeCompare(b.raceDay ?? '9') ||
        a.race.localeCompare(b.race),
    );
}

/** Races are listed without travel facts about their country; somebody still has to look them up. */
const reviewCountries = (races: RaceRecord[]): ReviewItem[] =>
  [...Map.groupBy(races, (r) => r.place.country)]
    .filter(([country]) => !countryInfo(country))
    .map(([country, there]) => ({
      race: country,
      reason: 'noCountry',
      what: `${countryNameJa(country)}の入国条件・通貨・電源（${there.map((r) => r.id).join('、')}）`,
      url: 'https://www.anzen.mofa.go.jp/',
      score: WEIGHT.noCountry + 5 * there.length,
    }));

function reviewRace(race: RaceRecord, today: Day): ReviewItem[] {
  const items: ReviewItem[] = [];
  const edition = nextEdition(race, today);
  const raceDay = edition && editionDays(edition)?.start;
  const add = (reason: Reason, what: string, fact?: Fact<unknown> | Check) =>
    items.push({
      race: race.id,
      reason,
      what,
      url: (fact && 'source' in fact && fact.source) || edition?.pages?.race || race.website,
      checkedOn: fact && checkedOn(fact),
      raceDay,
      score: WEIGHT[reason] + urgency(raceDay, today) + (isPopular(race) ? 15 : 0),
    });

  const look = (key: string, what: string, fact: Fact<unknown> | Check | undefined, missing?: Reason, group: FactGroup = groupOf(key)) => {
    if (!fact) return missing && add(missing, what);
    if (fact.status === 'conflict') return add('conflict', what, fact);
    if (fact.status === 'unverified') return add('unverified', what, fact);
    if (isDue(fact.checkedOn, interval(group, raceDay, today, entryOf(edition)), today)) return add('stale', what, fact);
    if (fact.status === 'reported') return add('thirdParty', what, fact);
  };

  look('basics', '基本情報', race.basics, undefined, 'basics');
  for (const [id, fact] of Object.entries(race.facts ?? {})) look(id, TOPICS[id as keyof typeof TOPICS].label, fact, undefined, 'basics');
  if (!edition) {
    add('noEdition', '開催年');
    return items;
  }

  if (editionState(edition, today) === 'postponed') add('disrupted', '開催日');
  look('dates', '開催日', edition.dates, 'noDate');
  look('place', '開催地', edition.place);
  const registration = edition.registration;
  if (registration && 'value' in registration && isOvertaken(registration.value, today)) add('overtaken', 'エントリー', registration);
  else look('registration', 'エントリー', registration, 'noEntry');
  look('fee', '参加費', edition.fee);

  const rules = topicsFor(race).filter((id) => TOPICS[id].scope === 'edition');
  for (const id of rules) look(id, TOPICS[id].label, edition.facts?.[id]);
  const missing = rules.filter((id) => TOPICS[id].critical && !edition.facts?.[id]);
  if (missing.length > 0) add('noRules', missing.map((id) => TOPICS[id].label).join('・'));
  return items;
}

export interface ReviewPage {
  url: string;
  score: number;
  items: ReviewItem[];
}

/** One visit settles everything that was read on the same page, such as the calendar of a series. */
export const byPage = (items: ReviewItem[]): ReviewPage[] =>
  [...Map.groupBy(items, (i) => i.url)]
    .map(([url, list]) => ({
      url,
      items: list,
      // The most pressing item decides; a page that settles many counts a little more.
      score: Math.max(...list.map((i) => i.score)) + Math.min(20, 2 * (list.length - 1)),
    }))
    .sort((a, b) => b.score - a.score || a.url.localeCompare(b.url));
