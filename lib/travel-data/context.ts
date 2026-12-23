import type { ContextItem } from '../race-data/context';
import { Trip, appliesTo, groupOfRule, inForce, isPageOld, isTravelStale, lastTravelDay, rulesOf } from './facts';
import { AREAS, idByNameJa, loadDestination, SECURITY } from './load';
import { Advisory, Area, AreaId, Day, Destination, PRACTICAL, PracticalId, RaceArea, Rule, RULE_TOPICS, RuleTopic, SecurityAuthority } from './schema';

/**
 * The travel facts for one traveller: what lib/claude.ts hands to the model, what the page shows
 * next to the generated text, and what is stored with the plan. Rules for other passports are
 * not in it, so nothing further down can show them by mistake.
 */

export interface TravelItem extends ContextItem {
  topic: RuleTopic;
  short: string;
  action?: string;
  apply?: string;
  window?: string;
  fee?: string;
  /** Who and what it is limited to, in words. */
  limits?: string;
  athletes?: string;
  from?: Day;
  until?: Day;
}

export interface AdvisoryRecord {
  issuer: string;
  source: string;
  checkedOn: Day;
  issuedOn?: Day;
  /** Last day it may be shown as the current state. */
  validThrough: Day;
  areas: Advisory['areas'];
  /** Of the host town. Missing: not known which area it is in. */
  place?: RaceArea;
}

export interface TravelRecord {
  country: string;
  nameJa: string;
  passport: string;
  /** Going home: entry rules are not listed. */
  ownCountry?: boolean;
  entry: TravelItem[];
  customs: TravelItem[];
  /** Airport checks, by the country the flight leaves from. `items` is empty when nobody has looked. */
  security: { leg: 'outbound' | 'return'; from: string; items: TravelItem[] }[];
  /** Money, transport, phone, water, food on the spot. Only what has been recorded. For the page only. */
  practical?: ContextItem[];
  /** Changing planes in these countries needs something of its own. */
  transit: { via: string; items: TravelItem[] }[];
  advisory?: AdvisoryRecord;
}

const limitsText = ({ for: { maxDays, by, condition } }: Rule): string | undefined =>
  [condition, maxDays && `${maxDays}日以内`, by === 'air' && '空路で入る場合'].filter(Boolean).join('、') || undefined;

export function travelItem(rule: Rule, today: Day): TravelItem {
  const { id, topic, short, text, action, apply, window, fee, athletes, from, until, source, checkedOn, status, note } = rule;
  const base = {
    key: id,
    label: RULE_TOPICS[topic].label,
    topic,
    short,
    text: [text, note].filter(Boolean).join(''),
    ...(action && { action }),
    ...(apply && { apply }),
    ...(window && { window }),
    ...(fee && { fee }),
    ...(limitsText(rule) && { limits: limitsText(rule) }),
    ...(athletes && { athletes }),
    ...(from && { from }),
    ...(until && { until }),
    ...(source && { source }),
    ...(checkedOn && { checkedOn }),
  };
  if (status === 'unverified' || !source || !checkedOn) return { ...base, trust: 'verify', reason: '出典の記録が無い' };
  if (isTravelStale(checkedOn, groupOfRule(rule), today)) return { ...base, trust: 'verify', reason: '確認から日が経っている' };
  if (isPageOld(rule, today)) return { ...base, trust: 'verify', reason: '参照したページの更新が古い' };
  if (status === 'reported') return { ...base, trust: 'verify', reason: '公的機関ではなく第三者の情報' };
  return {
    ...base,
    trust: status,
    validThrough: lastTravelDay(checkedOn, groupOfRule(rule)),
    expiry: '確認から日が経っている',
  };
}

/** Daily needs are looked at again as rarely as currency and sockets. */
function practicalItems({ practical }: Destination, today: Day): ContextItem[] {
  return (Object.keys(PRACTICAL) as PracticalId[]).flatMap((id): ContextItem[] => {
    const fact = practical?.[id];
    if (!fact || fact.status === 'conflict' || !('value' in fact)) return [];
    const base = { key: id, label: PRACTICAL[id], text: fact.value };
    if (fact.status === 'unverified') return [{ ...base, trust: 'verify' as const, reason: '出典の記録が無い' }];
    const { source, checkedOn } = fact;
    const evidence = { source, checkedOn };
    if (isTravelStale(checkedOn, 'practical', today)) return [{ ...base, ...evidence, trust: 'verify' as const, reason: OLD }];
    if (fact.status === 'reported') return [{ ...base, ...evidence, trust: 'verify' as const, reason: '公的機関ではなく第三者の情報' }];
    return [{ ...base, ...evidence, trust: 'confirmed' as const, validThrough: lastTravelDay(checkedOn, 'practical'), expiry: OLD }];
  });
}

const OLD = '確認から日が経っている';
const TOPIC_ORDER = Object.keys(RULE_TOPICS);

function pick(rules: Rule[], group: 'entry' | 'customs' | 'security', trip: Trip, today: Day): TravelItem[] {
  return rules
    .filter((r) => RULE_TOPICS[r.topic].group === group && appliesTo(r.for, trip) && inForce(r, today) !== 'over')
    .sort((a, b) => TOPIC_ORDER.indexOf(a.topic) - TOPIC_ORDER.indexOf(b.topic))
    .map((r) => travelItem(r, today));
}

/** Nobody has checked whether this passport needs a visa. Said out loud, or it reads as "no". */
const unknownVisa = (): TravelItem => ({ key: 'visa', topic: 'visa', label: 'ビザ', short: '', trust: 'unknown', text: '' });

export interface TravelInput {
  destination: Destination;
  areas: Record<AreaId, Area>;
  security: Record<string, SecurityAuthority>;
  /** Countries people often change planes in. */
  hubs: Destination[];
  /** id of the country the trip starts in, when it is known. */
  departure?: string;
  departureName?: string;
  passport: string;
  /** The race's id, for the advisory area of its host town. */
  raceId?: string;
}

/** The level of the host town: the race's own entry, or the one level that holds everywhere. */
export function raceArea(advisory: Advisory, raceId?: string): RaceArea | undefined {
  const own = raceId ? advisory.races?.[raceId] : undefined;
  if (own) return own;
  if (advisory.areas.length === 0) return { level: 0, area: '全域', basis: 'rest' };
  const [only, ...others] = advisory.areas;
  return only.whole && others.length === 0 ? { level: only.level, area: only.area, basis: 'named' } : undefined;
}

export function travelContext(input: TravelInput, today: Day): TravelRecord {
  const { destination, areas, security, hubs, departure, departureName, passport, raceId } = input;
  const own = destination.nameJa === passport;
  const rules = rulesOf(destination, areas);
  const entry = own ? [] : pick(rules, 'entry', { passport }, today);
  const visaKnown = entry.some((i) => i.topic === 'visa');
  const leg = (kind: 'outbound' | 'return', id: string | undefined, from: string) => ({
    leg: kind,
    from,
    items: id && security[id] ? pick(security[id].rules, 'security', { passport }, today) : [],
  });
  const { advisory } = destination;
  const abroad = departure !== destination.id;
  const place = advisory && raceArea(advisory, raceId);
  const practical = own ? [] : practicalItems(destination, today);
  return {
    country: destination.country,
    nameJa: destination.nameJa,
    passport,
    ...(own && { ownCountry: true }),
    entry: own || visaKnown ? entry : [unknownVisa(), ...entry],
    customs: abroad ? pick(rules, 'customs', { passport }, today) : [],
    security: abroad
      ? [
          ...(departure ? [leg('outbound', departure, departureName ?? '出発地')] : []),
          leg('return', destination.id, destination.nameJa),
        ]
      : [],
    ...(practical.length > 0 && { practical }),
    transit: abroad
      ? hubs
          .filter((hub) => hub.id !== destination.id && hub.id !== departure && hub.nameJa !== passport)
          .map((hub) => ({
            via: hub.nameJa,
            items: pick(rulesOf(hub, areas), 'entry', { passport, kind: 'transit' }, today),
          }))
          .filter(({ items }) => items.length > 0)
      : [],
    ...(advisory && {
      advisory: {
        issuer: advisory.issuer,
        source: advisory.source,
        checkedOn: advisory.checkedOn,
        ...(advisory.issuedOn && { issuedOn: advisory.issuedOn }),
        validThrough: lastTravelDay(advisory.checkedOn, 'advisory'),
        areas: advisory.areas,
        ...(place && { place }),
      },
    }),
  };
}

/** Their transit rules are recorded (Applies.trip). */
export const HUBS = ['USA', 'Canada', 'UK', 'New Zealand'];

/** Undefined for a country nobody has made a file for: the plan is then written without it. */
export async function findTravelRecord(
  place: { country: string; raceId?: string },
  traveller: { passport: string; departureCountry: string },
  today: Day,
): Promise<TravelRecord | undefined> {
  const destination = await loadDestination(place.country);
  if (!destination) return undefined;
  const hubs = (await Promise.all(HUBS.map(loadDestination))).filter((d): d is Destination => d !== undefined);
  return travelContext(
    {
      destination,
      areas: AREAS,
      security: SECURITY,
      hubs,
      departure: idByNameJa(traveller.departureCountry),
      departureName: traveller.departureCountry,
      passport: traveller.passport,
      raceId: place.raceId,
    },
    today,
  );
}
