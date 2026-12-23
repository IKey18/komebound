import type { Sport } from '../types';

/**
 * What data/races/<id>.json holds: one file per race, the only place race data is edited.
 * docs/RACE_DATA_SPEC.md explains it for whoever adds a race; race-tools/ checks it.
 *
 * Three layers: the race itself (what stays the same), its editions (what changes every year)
 * and the facts an athlete has to prepare for, kept where they belong.
 */

/** YYYY-MM-DD */
export type Day = string;

/* ---------- Where a fact comes from ---------- */

export interface Evidence {
  /** The page the fact was read on, not just the race's site. */
  source: string;
  checkedOn: Day;
  note?: string;
}

/**
 * A value together with how far it can be trusted. A field that is missing altogether means
 * nobody has looked. "Too old" is not stored: it follows from checkedOn (see facts.ts).
 */
export type Fact<T> =
  /** Read on the organiser's own page or a public body's. */
  | ({ status: 'confirmed'; value: T } & Evidence)
  /** Only a third party says so. */
  | ({ status: 'reported'; value: T } & Evidence)
  /** Checked at the source: there is no such thing. No date announced, no licence needed. */
  | ({ status: 'none' } & Evidence)
  /** A value without a source, such as one kept from before sources were recorded. */
  | { status: 'unverified'; value: T; note?: string }
  /** Sources of the same weight disagree. A person has to decide. */
  | { status: 'conflict'; claims: ({ value: T } & Evidence)[] };

/** The same for values stored as plain fields next to it. */
export type Check = ({ status: 'confirmed' | 'reported' } & Evidence) | { status: 'unverified'; note?: string };

/* ---------- Sports: discipline, format, series and division are four different things ---------- */

export const DISCIPLINES = {
  'road-running': 'ロードランニング',
  'trail-running': 'トレイルランニング',
  triathlon: 'トライアスロン',
  hyrox: 'HYROX',
} as const;
export type Discipline = keyof typeof DISCIPLINES;

interface Format {
  discipline: Discipline;
  label: string;
  /** Category of the directory's filter, the form and the checklist. */
  sport: Sport;
  /** What fits this format; a distance outside it is an error. */
  km?: [number, number];
  /** Shown as the distance when the race has no wording of its own. */
  distance?: string;
}

const formats = {
  'triathlon-full': { discipline: 'triathlon', label: 'フルディスタンス', sport: 'triathlon', km: [220, 230], distance: '226km' },
  'triathlon-half': { discipline: 'triathlon', label: 'ハーフディスタンス', sport: 'triathlon', km: [105, 120], distance: '113km' },
  'triathlon-olympic': { discipline: 'triathlon', label: 'オリンピックディスタンス', sport: 'triathlon', km: [45, 56], distance: '51.5km' },
  'triathlon-other': { discipline: 'triathlon', label: 'トライアスロン', sport: 'triathlon' },
  marathon: { discipline: 'road-running', label: 'フルマラソン', sport: 'marathon', km: [42, 42.5], distance: '42.195km' },
  'half-marathon': { discipline: 'road-running', label: 'ハーフマラソン', sport: 'marathon', km: [21, 21.3], distance: '21.0975km' },
  'road-ultra': { discipline: 'road-running', label: 'ロードのウルトラマラソン', sport: 'ultramarathon', km: [43, 2000] },
  'road-other': { discipline: 'road-running', label: 'ロードレース', sport: 'other', km: [1, 43] },
  'trail-ultra': { discipline: 'trail-running', label: 'トレイルのウルトラマラソン', sport: 'ultramarathon', km: [43, 2000] },
  'trail-short': { discipline: 'trail-running', label: 'トレイルランニング', sport: 'other', km: [1, 43] },
  hyrox: { discipline: 'hyrox', label: 'HYROX', sport: 'hyrox', distance: '1km×8本＋8種目' },
} satisfies Record<string, Format>;
export type FormatId = keyof typeof formats;
export const FORMATS: Record<FormatId, Format> = formats;

interface Series {
  label: string;
  /** At least one event of the race has to be one of these. */
  formats: FormatId[];
  /** Sites of the series owner. What they say about a race is official. */
  hosts: string[];
}

const series = {
  ironman: { label: 'IRONMAN', formats: ['triathlon-full'], hosts: ['ironman.com'] },
  'ironman-70.3': { label: 'IRONMAN 70.3', formats: ['triathlon-half'], hosts: ['ironman.com'] },
  challenge: {
    label: 'Challenge Family',
    formats: ['triathlon-full', 'triathlon-half', 'triathlon-olympic', 'triathlon-other'],
    hosts: ['challengefamily.com', 'challenge-family.com'],
  },
  wmm: { label: 'Abbott World Marathon Majors', formats: ['marathon'], hosts: ['worldmarathonmajors.com'] },
  utmb: { label: 'UTMB World Series', formats: ['trail-ultra', 'trail-short'], hosts: ['utmb.world'] },
  hyrox: { label: 'HYROX', formats: ['hyrox'], hosts: ['hyrox.com'] },
} satisfies Record<string, Series>;
export type SeriesId = keyof typeof series;
export const SERIES: Record<SeriesId, Series> = series;

/* ---------- Facts an athlete prepares for ---------- */

interface Topic {
  label: string;
  /** race: holds every year. edition: has to be read again for each year. */
  scope: 'race' | 'edition';
  /** Missing it can keep someone from starting, so an empty one is listed as unknown. */
  critical?: boolean;
  /** Default: every discipline. */
  disciplines?: Discipline[];
}

const topics = {
  course: { label: 'コースの特徴', scope: 'race' },
  climate: { label: '開催時期の気温', scope: 'race' },
  waterTemp: { label: '水温', scope: 'race', disciplines: ['triathlon'] },
  airports: { label: '最寄り空港', scope: 'race' },
  qualification: { label: '出場資格', scope: 'edition', critical: true },
  licence: { label: '競技ライセンス', scope: 'edition', critical: true, disciplines: ['triathlon'] },
  medical: { label: '健康診断書', scope: 'edition', critical: true, disciplines: ['road-running', 'trail-running', 'triathlon'] },
  documents: { label: '必要書類', scope: 'edition', critical: true },
  kit: { label: '必携装備', scope: 'edition', critical: true, disciplines: ['trail-running'] },
  wetsuit: { label: 'ウェットスーツの規定', scope: 'edition', disciplines: ['triathlon'] },
  cutoff: { label: '制限時間', scope: 'edition' },
  checkIn: { label: '選手受付', scope: 'edition' },
  startFinish: { label: 'スタートとフィニッシュ', scope: 'edition' },
  transition: { label: 'トランジションとバイク預託', scope: 'edition', disciplines: ['triathlon'] },
  bags: { label: '荷物預け・ギアバッグ', scope: 'edition' },
  access: { label: '会場への行き方', scope: 'edition' },
  stay: { label: '宿泊エリアと公式の宿', scope: 'edition' },
  aid: { label: 'エイド・補給', scope: 'edition' },
  equipment: { label: '機材の規定', scope: 'edition', disciplines: ['triathlon'] },
  rental: { label: 'バイクのレンタル', scope: 'edition', disciplines: ['triathlon'] },
} satisfies Record<string, Topic>;
export type TopicId = keyof typeof topics;
export const TOPICS: Record<TopicId, Topic> = topics;

/** One statement in Japanese. `for` limits it to some of the participants. */
export interface Note {
  text: string;
  for?: {
    /** ids of RaceRecord.events */
    events?: string[];
    /** Passport countries, as the form writes them: 日本. */
    nationalities?: string[];
    /** Age group, division, professional … */
    category?: string;
    /** General entry, lottery, travel agency … */
    entry?: string;
  };
}

export type TopicFacts = Partial<Record<TopicId, Fact<Note[]>>>;

/* ---------- Layer 1: the race ---------- */

export interface Place {
  /** A key of lib/countries.ts. */
  country: string;
  city: string;
  cityJa: string;
  /** [longitude, latitude], to about the town. */
  coords: [number, number];
  /** Needed where the country has several time zones. */
  timeZone?: string;
}

/** One distance or competition of the race. The first in the list stands for the race. */
export interface RaceEvent {
  id: string;
  name: string;
  format: FormatId;
  distanceKm?: number;
  climbM?: number;
  /** How the distance is shown, where the format's own wording does not fit. */
  distanceText?: string;
  /** Ways to take part over the same distance: Open, Pro, Doubles, Relay. Not formats. */
  divisions?: string[];
  check?: Check;
}

export interface RacePhoto {
  license: 'Unsplash';
  /** images.unsplash.com id, without the `photo-` prefix. */
  image: string;
  /** unsplash.com/photos/<page> */
  page: string;
  author: string;
  /** What it shows, as confirmed on the photo's own page. Used as alt text. */
  place: string;
  /** CSS object-position, when the subject is off centre. */
  position?: string;
}

export interface Ended {
  /** What happened, in one or two sentences for the reader. */
  note: string;
  source: string;
  checkedOn: Day;
  /** id of the race that took its place. */
  successor?: string;
}

export interface RaceRecord {
  /** Also the file name and the URL (/races/<id>). Never changes, whatever the race is called. */
  id: string;
  name: string;
  nameJa: string;
  /** Abbreviations and other spellings, for the search. */
  aliases?: string[];
  /** Names it had before, which are still in saved plans and in people's heads. */
  formerNames?: string[];
  discipline: Discipline;
  series?: SeriesId[];
  organizer?: string;
  website: string;
  /** Other sites of the organiser, without www. The website's and the series' count already. */
  officialHosts?: string[];
  /** Where the race is held now. An edition held elsewhere says so itself. */
  place: Place;
  /** Usual month, for browsing. Dates belong to the editions. */
  month: number;
  /** Covers name, host town, usual month and website. */
  basics: Check;
  description?: string;
  tagline?: string;
  badge?: string;
  photo?: RacePhoto;
  /** Position among equals in lists and suggestions; races without one follow by name. */
  order?: number;
  events: RaceEvent[];
  /** Races with a page of their own on the same weekend, so they are not taken for copies. */
  heldWith?: string[];
  /** What holds every year. */
  facts?: TopicFacts;
  /** Oldest first. */
  editions: Edition[];
  ended?: Ended;
}

/* ---------- Layer 2: one year ---------- */

export interface EditionDates {
  start: Day;
  /** Last day, when it is not the first. */
  end?: Day;
  /** Day of a single competition within the week: { "utmb": "2027-08-25" }. */
  byEvent?: Record<string, Day>;
}

export interface EditionPlace {
  /** Set when this edition is not in RaceRecord.place. */
  city?: string;
  venue?: string;
}

export const ENTRY_STATES = {
  not_yet: '受付前',
  open: '受付中',
  closed: '締切',
  sold_out: '売り切れ',
} as const;
export const ENTRY_METHODS = {
  general: '先着',
  lottery: '抽選',
  qualification: '資格制',
  invitation: '招待制',
} as const;

/** How to get in and whether it is possible now are separate: a lottery can be not open yet. */
export interface Registration {
  /** Of the race's first event. Missing when the official page does not say. */
  state?: keyof typeof ENTRY_STATES;
  /** Events whose state differs: { "10k": "open" } where the others are closed. */
  byEvent?: Record<string, keyof typeof ENTRY_STATES>;
  methods?: (keyof typeof ENTRY_METHODS)[];
  opensOn?: Day;
  closesOn?: Day;
}

export interface Fee {
  amount: number;
  /** ISO 4217 */
  currency: string;
  /** id of RaceRecord.events; the first one by default. */
  event?: string;
}

export interface Edition {
  /** The year it starts in. */
  year: number;
  /** Official name of that year, when the sponsor changed it. */
  name?: string;
  /** "131st" → 131 */
  number?: number;
  /** "none": checked, and no date has been announced. */
  dates?: Fact<EditionDates>;
  place?: Fact<EditionPlace>;
  registration?: Fact<Registration>;
  fee?: Fact<Fee[]>;
  /** Links only. That a page exists does not mean a fact was read on it. */
  pages?: { race?: string; entry?: string; guide?: string };
  facts?: TopicFacts;
  disruption?: { kind: 'cancelled' | 'postponed'; note: string } & Evidence;
}
