import {
  checkedOn,
  editionDays,
  editionState,
  FactGroup,
  groupOf,
  isOvertaken,
  isStale,
  nextEdition,
  topicsFor,
} from '../lib/race-data/facts';
import { Check, Day, Fact, RaceRecord, TOPICS } from '../lib/race-data/schema';

/**
 * What a person should look up next, most pressing first. Only the next edition counts: what
 * is recorded about past years may stay as it is.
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
}

const ORDER = Object.keys(REASONS) as Reason[];

export function review(races: RaceRecord[], today: Day): ReviewItem[] {
  return races
    .filter((race) => !race.ended)
    .flatMap((race) => reviewRace(race, today))
    .sort(
      (a, b) =>
        ORDER.indexOf(a.reason) - ORDER.indexOf(b.reason) ||
        (a.raceDay ?? '9').localeCompare(b.raceDay ?? '9') ||
        a.race.localeCompare(b.race),
    );
}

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
    });

  const look = (key: string, what: string, fact: Fact<unknown> | Check | undefined, missing?: Reason, group: FactGroup = groupOf(key)) => {
    if (!fact) return missing && add(missing, what);
    if (fact.status === 'conflict') return add('conflict', what, fact);
    if (fact.status === 'unverified') return add('unverified', what, fact);
    if (isStale(fact.checkedOn, group, today)) return add('stale', what, fact);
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
