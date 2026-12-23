import { daysBetween, isoDay, parseDay } from '../day';
import { Applies, Area, AreaId, Day, Destination, PASSPORTS, Rule, RULE_TOPICS } from './schema';

/** Which rules hold for whom and when, and how old they may get. */

/* ---------- Age ---------- */

/** Days after which somebody has to look at the source again. */
export const TRAVEL_RECHECK_DAYS = {
  advisory: 30,
  /** "Has not started yet" can end any week. */
  pending: 30,
  entry: 90,
  customs: 180,
  security: 180,
  /** Tap water, buses, cards: slower than rules, faster than currency. */
  practical: 365,
  /** Currency, emergency numbers, sockets. */
  basics: 730,
} as const;
export type TravelGroup = keyof typeof TRAVEL_RECHECK_DAYS;

/** A page nobody has touched for this long does not make a fact fresh by being read today. */
export const PAGE_TOO_OLD_DAYS = 730;

const DAY_MS = 24 * 60 * 60 * 1000;
export const shiftDay = (day: Day, days: number): Day => isoDay(new Date(parseDay(day)!.getTime() + days * DAY_MS));
const age = (day: Day, today: Day) => daysBetween(parseDay(day)!, parseDay(today)!);

export const groupOfRule = (rule: Pick<Rule, 'topic' | 'status'>): TravelGroup =>
  rule.status === 'none' ? 'pending' : RULE_TOPICS[rule.topic].group;

export const isTravelStale = (checkedOn: Day, group: TravelGroup, today: Day): boolean =>
  age(checkedOn, today) > TRAVEL_RECHECK_DAYS[group];

export const lastTravelDay = (checkedOn: Day, group: TravelGroup): Day =>
  shiftDay(checkedOn, TRAVEL_RECHECK_DAYS[group]);

export const isPageOld = (rule: Pick<Rule, 'pageUpdatedOn'>, today: Day): boolean =>
  rule.pageUpdatedOn !== undefined && age(rule.pageUpdatedOn, today) > PAGE_TOO_OLD_DAYS;

/* ---------- Who and when ---------- */

export interface Trip {
  /** As the form writes it. Anything unknown is treated like "その他". */
  passport: string;
  days?: number;
  kind?: 'visit' | 'transit';
}

/** Whether a rule was written for this traveller. In doubt it is left out, not stretched. */
export function appliesTo(applies: Applies, { passport, days, kind = 'visit' }: Trip): boolean {
  if (applies.passports !== 'any' && !applies.passports.some((p) => p === passport)) return false;
  if (days !== undefined && applies.maxDays !== undefined && days > applies.maxDays) return false;
  const trip = applies.trip ?? 'visit';
  return trip === 'both' || trip === kind;
}

export const isKnownPassport = (passport: string): boolean => PASSPORTS.some((p) => p === passport);

/** On `day`: not in force yet, in force, or over. */
export function inForce({ from, until }: { from?: Day; until?: Day }, day: Day): 'before' | 'yes' | 'over' {
  if (from && day < from) return 'before';
  return until && day > until ? 'over' : 'yes';
}

/** The destination's own rules, then those of the areas it says it belongs to. */
export function rulesOf(place: Pick<Destination, 'rules' | 'areas'>, areas: Record<AreaId, Area>): Rule[] {
  return [...place.rules, ...(place.areas ?? []).flatMap((id) => areas[id].rules)];
}
