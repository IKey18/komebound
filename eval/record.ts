import { createHash } from 'crypto';
import { PLAN_VERSION } from '../lib/cache';
import { EFFORT, MAX_SEARCHES, MODEL } from '../lib/claude';
import type { TravelItem, TravelRecord } from '../lib/travel-data/context';
import type { RuleTopic } from '../lib/travel-data/schema';
import { readTravel } from '../travel-tools/files';
import type { GenerationUsage } from '../lib/generation-cost';
import { buildBriefingPrompt, SYSTEM_PROMPT } from '../lib/prompts';
import type { RaceContext, Trust } from '../lib/race-data/context';
import { Briefing, BriefingInput, SPORTS } from '../lib/types';
import { readRaceFiles } from '../race-tools/files';

/** One generation, kept whole, so that it can be scored again when the scorer improves. */
export interface RunRecord {
  caseId: string;
  /** 1, 2, … when a case is generated more than once to see how much the answer varies. */
  repeat: number;
  input: BriefingInput;
  startedAt: string;
  /** null: not measured. */
  seconds: number | null;
  usage: GenerationUsage | null;
  searches: string[];
  /** Every page the searches returned; null when that was not kept. */
  results: { url: string; title: string }[] | null;
  error?: string;
  briefing: Briefing | null;
  /**
   * What the race directory gave the model. null: the race is not listed. Missing: recorded
   * before the directory was connected (Phase 7E).
   */
  raceContext?: RaceContext | null;
}

/** What produced the records. Two runs are comparable when only what you changed differs. */
export interface RunManifest {
  id: string;
  createdAt: string;
  model: string;
  effort: string;
  maxSearches: number;
  planVersion: number;
  promptHash: string;
  dataHash: string;
  /** Commit of the code; a trailing "+" means there were changes on top of it. */
  commit: string;
  note?: string;
}

const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 12);

/** A record with one item of every kind, so that any wording of the race block shows. */
const TRUSTS: Trust[] = ['confirmed', 'none', 'verify', 'conflict', 'unknown'];
const SAMPLE_RACE: RaceContext = {
  id: 'r',
  name: 'R',
  nameJa: 'R',
  otherNames: ['R2'],
  series: ['S'],
  events: [{ name: 'E', format: 'F', distanceKm: 1, climbM: 1, divisions: ['D'] }],
  place: { country: 'C', city: 'T', cityJa: 'T' },
  usualMonth: 1,
  edition: { year: 2027, name: 'R', state: 'scheduled', pages: {} },
  previousYear: 2026,
  items: TRUSTS.map((trust) => ({
    key: trust,
    label: trust,
    trust,
    text: 'x',
    source: 'https://example.com/',
    checkedOn: '2026-01-01',
    reason: 'y',
    claims: [{ text: 'a', source: 'https://example.com/', checkedOn: '2026-01-01' }],
  })),
  officialUrls: ['https://example.com/'],
  officialHosts: ['example.com'],
};
const ENDED_RACE: RaceContext = {
  ...SAMPLE_RACE,
  edition: undefined,
  items: [],
  ended: { note: 'n', source: 'https://example.com/', checkedOn: '2026-01-01' },
};

/** One of each kind, so that a change to how the travel facts are worded changes the hash. */
const travelItem = (topic: RuleTopic, trust: TravelItem['trust']): TravelItem => ({
  key: topic, topic, label: topic, trust, short: 'S', text: 'T', source: 'https://example.com/', checkedOn: '2026-01-01',
  reason: 'R', limits: 'L', window: 'W', fee: 'F', from: '2026-02-01', until: '2026-03-01', athletes: 'A',
});
const SAMPLE_TRAVEL: TravelRecord = {
  country: 'C', nameJa: 'N', passport: '日本',
  entry: [travelItem('visa', 'confirmed'), travelItem('authorisation', 'none'), travelItem('documents', 'verify'), travelItem('passport', 'unknown')],
  customs: [travelItem('food', 'confirmed')],
  security: [{ leg: 'outbound', from: 'O', items: [travelItem('liquids', 'confirmed')] }, { leg: 'return', from: 'N', items: [travelItem('powder', 'confirmed')] }],
  transit: [{ via: 'V', items: [travelItem('authorisation', 'confirmed')] }],
  advisory: {
    issuer: 'I', source: 'https://example.com/', checkedOn: '2026-01-01', validThrough: '2026-01-31',
    areas: [{ level: 2, area: 'X' }], place: { level: 2, area: 'X', basis: 'named' },
  },
};

/** Changes with any wording in the prompt, for any sport, with and without a directory record. */
export function promptHash(): string {
  const now = new Date('2026-01-01T00:00:00Z');
  const blank = { raceName: 'R', departureCountry: 'D', departureCity: 'C', passportCountry: 'P' };
  return hash([
    SYSTEM_PROMPT,
    ...SPORTS.map((sport) => buildBriefingPrompt({ ...blank, sport }, now)),
    ...[SAMPLE_RACE, ENDED_RACE].map((race) => buildBriefingPrompt({ ...blank, sport: 'triathlon' }, now, race)),
    buildBriefingPrompt({ ...blank, sport: 'marathon' }, now, undefined, SAMPLE_TRAVEL),
  ]);
}

/** Changes with any race file and the country facts. Read from the folder: run from the repository root. */
export const dataHash = (): string => hash([[...readRaceFiles()], readTravel()]);

export const currentSetup = () => ({
  model: MODEL,
  effort: EFFORT,
  maxSearches: MAX_SEARCHES,
  planVersion: PLAN_VERSION,
  promptHash: promptHash(),
  dataHash: dataHash(),
});
