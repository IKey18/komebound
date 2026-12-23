import type { RaceContext } from './race-data/context';
import type { TravelRecord } from './travel-data/context';

export const SPORTS = ['triathlon', 'marathon', 'hyrox', 'ultramarathon', 'other'] as const;
export type Sport = (typeof SPORTS)[number];

export function isSport(value: unknown): value is Sport {
  return typeof value === 'string' && (SPORTS as readonly string[]).includes(value);
}

/** The host country is not on file, or the traveller does not know it. */
export const UNKNOWN_COUNTRY = 'unknown';

export interface BriefingInput {
  raceName: string;
  departureCountry: string;
  departureCity: string;
  sport: Sport;
  passportCountry: string;
  /**
   * Host country as the traveller picked it, for a race the directory does not list: a key of
   * COUNTRIES, or UNKNOWN_COUNTRY. Never set for a listed race, whose country is on file.
   */
  raceCountry?: string;
  travelDate?: string;
}

export const REGISTRATION_STATUSES = ['open', 'closed', 'not_yet', 'completed', 'unknown'] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export interface RaceMeta {
  /** Next edition, YYYY-MM-DD. Only a real day that had not passed when the plan was made. */
  raceDate?: string;
  /** The page raceDate was read on. Anything but the race's own site leaves the date open. */
  raceDateSource?: string;
  /** Previous edition, when the next one has no announced date. */
  lastRaceDate?: string;
  /** Host town found by the search, "Davao City, Philippines". Compared with the directory. */
  venue?: string;
  registrationStatus: RegistrationStatus;
  /** YYYY-MM-DD */
  registrationDeadline?: string;
  raceWebsite?: string;
}

export interface AppItem {
  name: string;
  purpose: string;
  ios?: boolean;
  android?: boolean;
}

export interface BriefingSection {
  title: string;
  content: string;
  sources: string[];
  items?: AppItem[];
}

export interface BriefingSections {
  visa: BriefingSection;
  flight: BriefingSection;
  accommodation: BriefingSection;
  food: BriefingSection;
  weather: BriefingSection;
  equipment: BriefingSection;
  currency: BriefingSection;
  safety: BriefingSection;
  apps: BriefingSection;
}

export interface Briefing {
  raceName: string;
  generatedAt: string;
  raceMeta?: RaceMeta;
  sections: BriefingSections;
  input?: BriefingInput;
  /**
   * What the race database knew when the plan was made, for a listed race. The page shows its
   * facts as they are (lib/race-facts.ts); kept with the plan so that a shared plan never takes
   * on facts that came after it. Plans made before 2026-12-21 have none.
   */
  raceRecord?: RaceContext;
  /** The travel facts it was written from, for this passport and departure. Missing on plans made before 2026-12-23. */
  travelRecord?: TravelRecord;
}

export interface GenerateResponse {
  status: 'success' | 'error';
  briefing?: Briefing;
  error?: string;
}

export interface HistoryEntry {
  id: string;
  raceName: string;
  sport: string;
  viewedAt: string;
}

export const SPORT_LABELS: Record<Sport, string> = {
  triathlon: 'トライアスロン',
  marathon: 'マラソン',
  hyrox: 'HYROX',
  ultramarathon: 'ウルトラマラソン',
  other: 'その他',
};

export const SECTION_KEYS = [
  'visa',
  'flight',
  'accommodation',
  'food',
  'weather',
  'equipment',
  'currency',
  'safety',
  'apps',
] as const;

export type SectionKey = typeof SECTION_KEYS[number];

export const SECTION_TITLES: Record<SectionKey, string> = {
  visa: '🛂 ビザ・入国',
  flight: '✈️ フライト・空港移動',
  accommodation: '🏨 宿泊エリア',
  food: '🍝 レース前後の食事',
  weather: '🌡️ 気候・天候',
  equipment: '🚴 機材輸送',
  currency: '💰 通貨・決済',
  safety: '⚠️ 注意事項',
  apps: '📱 必須現地アプリ',
};

export const BRIEFING_PHASES: {
  id: string;
  label: string;
  sublabel: string;
  sections: SectionKey[];
}[] = [
  {
    id: 'pre',
    label: '出発前',
    sublabel: 'Before Departure',
    sections: ['visa', 'equipment', 'currency'],
  },
  {
    id: 'travel',
    label: '渡航',
    sublabel: 'In Transit',
    sections: ['flight'],
  },
  {
    id: 'local',
    label: '現地',
    sublabel: 'On The Ground',
    sections: ['accommodation', 'food', 'weather', 'safety', 'apps'],
  },
];
