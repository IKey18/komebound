import { createHash } from 'crypto';
import { PLAN_VERSION } from '../lib/cache';
import { EFFORT, MAX_SEARCHES, MODEL } from '../lib/claude';
import { COUNTRIES } from '../lib/countries';
import type { GenerationUsage } from '../lib/generation-cost';
import { buildBriefingPrompt, SYSTEM_PROMPT } from '../lib/prompts';
import { PLACE_JA } from '../lib/race-places';
import { RACES } from '../lib/races';
import { Briefing, BriefingInput, SPORTS } from '../lib/types';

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

/** Changes with any wording in the prompt, for any sport. */
export function promptHash(): string {
  const now = new Date('2026-01-01T00:00:00Z');
  const blank = { raceName: 'R', departureCountry: 'D', departureCity: 'C', passportCountry: 'P' };
  return hash([SYSTEM_PROMPT, ...SPORTS.map((sport) => buildBriefingPrompt({ ...blank, sport }, now))]);
}

/** Changes with the race directory and the country facts. */
export const dataHash = (): string => hash([RACES, COUNTRIES, PLACE_JA]);

export const currentSetup = () => ({
  model: MODEL,
  effort: EFFORT,
  maxSearches: MAX_SEARCHES,
  planVersion: PLAN_VERSION,
  promptHash: promptHash(),
  dataHash: dataHash(),
});
