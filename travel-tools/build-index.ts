import type { CountryInfo, DangerArea, JapaneseEntry, UnsourcedField } from '../lib/countries';
import { appliesTo, isPageOld, rulesOf } from '../lib/travel-data/facts';
import { Destination, Fact, Rule, RULE_TOPICS, RuleTopic } from '../lib/travel-data/schema';
import type { TravelData } from './files';

/** data/travel/ → what the browser loads: data/travel-index.json. */

const ORDER = Object.keys(RULE_TOPICS) as RuleTopic[];
/** 「180日間で90日以内はビザ不要」 comes first, then what to apply for, then the passport. */
const IN_SUMMARY: RuleTopic[] = ['visa', 'authorisation', 'arrivalCard', 'passport', 'documents'];

function japaneseEntry(place: Destination, areas: TravelData['areas']): JapaneseEntry | undefined {
  const rules = rulesOf(place, areas)
    .filter((r) => IN_SUMMARY.includes(r.topic) && r.status !== 'none' && appliesTo(r.for, { passport: '日本' }))
    .sort((a, b) => ORDER.indexOf(a.topic) - ORDER.indexOf(b.topic));
  const sourced = rules.filter((r): r is Rule & { source: string; checkedOn: string } => Boolean(r.source && r.checkedOn));
  if (sourced.length === 0) return undefined;
  const actions = rules.filter((r) => r.action && r.topic !== 'passport').map((r) => r.action);
  const untils = rules.flatMap((r) => r.until ?? []).sort();
  const oldest = sourced.map((r) => r.checkedOn).sort()[0];
  // Where to apply says more than where the rule was read, but only an official page is linked.
  const main = sourced.find((r) => r.topic === 'visa' || r.topic === 'authorisation') ?? sourced[0];
  const doubtful = rules.some((r) => r.status !== 'confirmed' || isPageOld(r, r.checkedOn ?? oldest));
  return {
    summary: rules.map((r) => r.short).join('。'),
    action: actions.length > 0 ? actions.join('、') : 'パスポートの残存期間を確かめる',
    url:
      sourced.find((r) => r.topic === 'authorisation' && r.apply)?.apply ??
      place.areas?.map((id) => areas[id]).find((area) => area.guide && area.rules.includes(main))?.guide ??
      main.source,
    checkedOn: oldest,
    ...(doubtful && { doubtful }),
    ...(untils.length > 0 && { until: untils[0] }),
  };
}

const isDanger = (place: { level: number; area: string }): place is DangerArea => place.level >= 2;

/** Only what a warning needs: host towns of level 2 and up that are certain. */
function dangerOf({ advisory }: Destination): CountryInfo['danger'] {
  if (!advisory) return undefined;
  const [first] = advisory.areas;
  const whole = advisory.areas.length === 1 && first.whole && isDanger(first) ? { level: first.level, area: first.area } : undefined;
  const races = Object.entries(advisory.races ?? {}).flatMap(([id, place]) =>
    place.basis !== 'unclear' && isDanger(place) ? [[id, { level: place.level, area: place.area }] as const] : [],
  );
  if (!whole && races.length === 0) return undefined;
  const { source, checkedOn } = advisory;
  return { source, checkedOn, ...(whole && { whole }), ...(races.length > 0 && { races: Object.fromEntries(races) }) };
}

const valueOf = <T>(fact: Fact<T> | undefined): T | undefined => (fact && 'value' in fact ? fact.value : undefined);

function countryEntry(place: Destination, areas: TravelData['areas']): CountryInfo {
  const { currency, power, emergency, driving, tipping } = place.basics;
  const fields: [UnsourcedField, Fact<unknown> | undefined][] = [
    ['currency', currency],
    ['power', power],
    ['emergency', emergency],
    ['driving', driving],
    ['tipping', tipping],
  ];
  const side = valueOf(driving);
  // JSON leaves out what is undefined.
  return {
    id: place.id,
    nameJa: place.nameJa,
    timeZone: place.timeZone,
    currency: valueOf(currency),
    ...valueOf(power),
    entry: japaneseEntry(place, areas),
    emergency: valueOf(emergency),
    tipping: valueOf(tipping),
    drivesOnLeft: side && side === 'left',
    unsourced: fields.filter(([, fact]) => fact?.status === 'unverified').map(([field]) => field),
    danger: dangerOf(place),
  };
}

export function buildIndex({ places, areas }: TravelData): Record<string, CountryInfo> {
  return Object.fromEntries(places.map((place) => [place.country, countryEntry(place, areas)]));
}
