import type { Day, Evidence, Fact } from '../race-data/schema';

/**
 * What data/travel/<id>.json holds: one file per destination, the only place travel data is
 * edited. docs/TRAVEL_DATA_SPEC.md explains it; travel-tools/ checks it. It knows nothing about
 * races except in `advisory.races`, which says which advisory area a host town lies in.
 *
 * A destination is wherever one set of entry rules applies, so territories have files of their
 * own (Greenland, Réunion, Hong Kong) and take nothing over from the state they belong to.
 */

/* ---------- Rules ---------- */

interface Topic {
  label: string;
  /** entry: immigration. customs: what may be brought into the country. security: airport checks. */
  group: 'entry' | 'customs' | 'security';
}

const topics = {
  visa: { label: 'ビザ', group: 'entry' },
  authorisation: { label: '電子渡航認証', group: 'entry' },
  arrivalCard: { label: '入国カード・事前申告', group: 'entry' },
  passport: { label: 'パスポートの残存期間・余白', group: 'entry' },
  documents: { label: '必要書類', group: 'entry' },
  biometrics: { label: '入国時の登録', group: 'entry' },
  food: { label: '食品・補給食', group: 'customs' },
  medicine: { label: '医薬品', group: 'customs' },
  equipment: { label: 'スポーツ用品', group: 'customs' },
  liquids: { label: 'ジェル・液体（機内）', group: 'security' },
  powder: { label: '粉末（機内）', group: 'security' },
  co2: { label: 'CO2カートリッジ', group: 'security' },
} satisfies Record<string, Topic>;
export type RuleTopic = keyof typeof topics;
export const RULE_TOPICS: Record<RuleTopic, Topic> = topics;

/** The passports the form offers. "その他" is not a nationality: only rules for everyone fit it. */
export const PASSPORTS = [
  '日本', 'アメリカ', 'イギリス', 'ドイツ', 'フランス', 'オーストラリア', 'カナダ', '韓国', '中国', 'シンガポール',
] as const;
export type Passport = (typeof PASSPORTS)[number];

/** Who and what a rule is for. Required, because a rule without it would be read as everyone's. */
export interface Applies {
  /** "any": the source says every foreign visitor. Otherwise only those the source names. */
  passports: Passport[] | 'any';
  /** Longest stay the rule covers. */
  maxDays?: number;
  /** Arrivals it is limited to, when the source says so. */
  by?: 'air';
  /** Visits: the default. Transit: changing planes there on the way to another country. */
  trip?: 'visit' | 'transit' | 'both';
  /** Anything else the reader has to match, in words: 「観光・商用・スポーツ大会」. */
  condition?: string;
}

/**
 * confirmed  read on a page of the authority itself, or of the Japanese foreign ministry
 * reported   only someone else says so
 * none       checked: there is no such rule, or it has not started
 * unverified kept without a source
 */
export type RuleStatus = 'confirmed' | 'reported' | 'none' | 'unverified';

export interface Rule {
  /** Unique within the destination, its areas included. */
  id: string;
  topic: RuleTopic;
  /** For the one-line summary: 「90日以内はビザ不要」. */
  short: string;
  /** The rule in one to three sentences. */
  text: string;
  /** What to do about it, for the preparation timeline. */
  action?: string;
  for: Applies;
  status: RuleStatus;
  source?: string;
  checkedOn?: Day;
  /** The day the page itself says it was updated. An old page is not a fresh fact. */
  pageUpdatedOn?: Day;
  /** Where to apply or register. Only the official site. */
  apply?: string;
  /** Application window or deadline, in words: 「到着の3日前から」. */
  window?: string;
  /** Only what an official page states, with the date in checkedOn. */
  fee?: string;
  /** First and last day it is in force, when the source gives them. */
  from?: Day;
  until?: Day;
  /** What it means for gels, powder or bikes. Our reading, never part of the rule. */
  athletes?: string;
  note?: string;
}

/* ---------- Places ---------- */

export type AreaId = 'schengen' | 'eu-food';

/** Rules several destinations share. A destination has them only when it lists the area. */
export interface Area {
  nameJa: string;
  /** General page for readers, when the rules were read on the page of one of the countries. */
  guide?: string;
  rules: Rule[];
}

/** Airport security belongs to the country a flight leaves from, not to the destination. */
export interface SecurityAuthority {
  nameJa: string;
  rules: Rule[];
}

export interface Power {
  plugs: string[];
  voltage: string;
  /** Whether a Japanese (type A) plug fits without an adapter. */
  japanesePlugFits: boolean;
}

/** A missing one means nobody has looked. "unverified" is a value kept from before sources were recorded. */
export interface Basics {
  currency?: Fact<{ code: string; nameJa: string }>;
  languages?: Fact<string>;
  power?: Fact<Power>;
  emergency?: Fact<string>;
  driving?: Fact<'left' | 'right'>;
  tipping?: Fact<string>;
}

/** Daily needs. Prices are left out: they go stale faster than anyone checks them. */
export const PRACTICAL = {
  transport: '公共交通・配車',
  cash: '現金とカード',
  atm: 'ATM',
  mobile: 'eSIM・SIM',
  water: '水道水',
  food: '食料と補給食の調達',
} as const;
export type PracticalId = keyof typeof PRACTICAL;

/* ---------- Danger information ---------- */

export type DangerLevel = 0 | 1 | 2 | 3 | 4;

export interface Advisory {
  issuer: '外務省';
  source: string;
  checkedOn: Day;
  /** Day the information in force was issued. Missing when there is none. */
  issuedOn?: Day;
  /** Highest first. Empty: checked, and nothing is issued for the destination. */
  areas: { level: 1 | 2 | 3 | 4; area: string; whole?: boolean }[];
  /**
   * Host towns, by race id. Needed as soon as the level is not the same everywhere: a race that
   * is missing here is shown as "not known", never as safe and never with the country's worst level.
   */
  races?: Record<string, RaceArea>;
}

export interface RaceArea {
  level: DangerLevel;
  area: string;
  /**
   * named    the ministry names the town or its region
   * rest     it falls under "everywhere else", or outside every area named
   * unclear  the course or the town may touch the area; somebody has to look at the map
   */
  basis: 'named' | 'rest' | 'unclear';
  note?: string;
}

export interface Destination {
  /** Also the file name: ISO 3166-1 alpha-2, in small letters. */
  id: string;
  /** As races write it: a RaceRecord's place.country. */
  country: string;
  nameJa: string;
  /** Official name, as the Japanese foreign ministry writes it. */
  officialName?: string;
  /** id of the state a territory belongs to. Nothing is inherited from it. */
  partOf?: string;
  /** Default IANA zone; races in countries with several have their own. */
  timeZone: string;
  areas?: AreaId[];
  basics: Basics;
  practical?: Partial<Record<PracticalId, Fact<string>>>;
  rules: Rule[];
  advisory?: Advisory;
}

export type { Day, Evidence, Fact };
