import { Check, Day, Edition, Fact, RaceRecord, TOPICS } from '../lib/race-data/schema';
import { nextEdition, sourceKind } from '../lib/race-data/facts';
import type { RacePatch } from './merge';

/**
 * "I looked, and it still says the same." Written as an import, so that it is shown first and
 * can be taken back like one. A value that has changed goes through a normal import instead.
 */

type Known = Fact<unknown> | Check;
const EDITION_FACTS = ['dates', 'place', 'registration', 'fee'] as const;

export interface Seen {
  /** Only these fields: basics, dates, registration, fee, or a topic such as cutoff. */
  fields?: ReadonlySet<string>;
  /** Only what was read on this page. */
  page?: string;
  /** The official page that says the same: what a third party reported becomes confirmed. */
  official?: string;
}

export function seenPatch(race: RaceRecord, today: Day, { fields, page, official }: Seen): RacePatch | undefined {
  if (official && sourceKind(official, race) === 'third-party') {
    throw new Error(`${race.id}：公式でも公的機関でもないページ：${official}`);
  }
  const fresh = (key: string, fact: Known | undefined): Known | undefined => {
    if (!fact || !('source' in fact) || (fields && !fields.has(key)) || (page && fact.source !== page)) return undefined;
    if (!official) return { ...fact, checkedOn: today };
    return { ...fact, status: fact.status === 'reported' ? 'confirmed' : fact.status, source: official, checkedOn: today } as Known;
  };
  const pick = (facts: object | undefined, keys: readonly string[]) =>
    Object.fromEntries(
      keys.flatMap((key) => {
        const fact = fresh(key, (facts as Record<string, Known> | undefined)?.[key]);
        return fact ? [[key, fact]] : [];
      }),
    );
  const topics = Object.keys(TOPICS);
  const some = (o: object) => Object.keys(o).length > 0;

  const edition: Edition | undefined = nextEdition(race, today);
  const yearly = pick(edition, EDITION_FACTS);
  const rules = pick(edition?.facts, topics);
  const always = pick(race.facts, topics);
  const basics = fresh('basics', race.basics);
  if (!basics && ![yearly, rules, always].some(some)) return undefined;
  return {
    id: race.id,
    ...(basics && { basics }),
    ...(some(always) && { facts: always }),
    ...(edition && (some(yearly) || some(rules)) && { editions: [{ year: edition.year, ...yearly, ...(some(rules) && { facts: rules }) }] }),
  } as RacePatch;
}
