import index from '../data/travel-index.json';

/**
 * Travel facts per destination, in the short form every page can afford to load. Built by
 * `npm run travel build` from data/travel/, which has the sources, the dates and the rules for
 * other passports. Never edited by hand.
 *
 * A field that is missing has not been checked. `unsourced` names those kept without a source.
 */

/** Where to send a reader for whom the country is not on file. */
export const MOFA_URL = 'https://www.anzen.mofa.go.jp/';

export type UnsourcedField = 'currency' | 'power' | 'emergency' | 'driving' | 'tipping';

/** For a Japanese ordinary passport and a short stay. Other passports: lib/travel-data/. */
export interface JapaneseEntry {
  /** The rules in one or two lines. */
  summary: string;
  /** What to do, for the preparation timeline. */
  action: string;
  url: string;
  /** Day of the oldest check behind the summary. */
  checkedOn: string;
  /** Not confirmed at a public body, or read on a page that is itself old. */
  doubtful?: boolean;
  /** Last day of the shortest-lived rule in it. */
  until?: string;
}

export interface DangerArea {
  level: 2 | 3 | 4;
  area: string;
}

export interface CountryInfo {
  /** ISO 3166-1 alpha-2, small letters. */
  id: string;
  nameJa: string;
  /** Default IANA zone; races in multi-zone countries have their own. */
  timeZone: string;
  currency?: { code: string; nameJa: string };
  plugs?: string[];
  voltage?: string;
  /** Whether a Japanese (type A) plug fits without an adapter. */
  japanesePlugFits?: boolean;
  entry?: JapaneseEntry;
  emergency?: string;
  tipping?: string;
  drivesOnLeft?: boolean;
  unsourced: UnsourcedField[];
  /** Danger information of level 2 and up: everywhere, or by race. Read through lib/danger.ts. */
  danger?: { source: string; checkedOn: string; whole?: DangerArea; races?: Record<string, DangerArea> };
}

export const COUNTRIES = index as Record<string, CountryInfo>;

export function countryInfo(country: string): CountryInfo | undefined {
  return Object.hasOwn(COUNTRIES, country) ? COUNTRIES[country] : undefined;
}

/**
 * Names of host countries nobody has made a file for. A race needs only this, a flag and a
 * region to be listed; its pages say that the travel facts are missing. Empty at the moment.
 */
export const NAMES_ONLY: Record<string, string> = {};

export const countryNameJa = (country: string): string | undefined =>
  countryInfo(country)?.nameJa ?? (Object.hasOwn(NAMES_ONLY, country) ? NAMES_ONLY[country] : undefined);
