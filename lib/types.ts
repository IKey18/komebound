export type Sport = 'triathlon' | 'marathon' | 'hyrox' | 'ultramarathon' | 'other';

export interface BriefingInput {
  raceName: string;
  departureCountry: string;
  departureCity: string;
  sport: Sport;
  passportCountry: string;
  travelDate?: string;
}

export type RegistrationStatus =
  | 'open'
  | 'closed'
  | 'not_yet'
  | 'completed'
  | 'unknown';

export interface RaceMeta {
  raceDate?: string;            // "2027-05-09" or descriptive fallback
  raceDateDisplay?: string;     // human readable e.g. "2027年5月9日"
  registrationStatus: RegistrationStatus;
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
