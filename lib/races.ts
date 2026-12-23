import index from '../data/race-index.json';
import { isUnlisted } from './danger';
import type { Discipline } from './race-data/schema';
import { Sport } from './types';

/**
 * The race directory as the pages use it. The data itself is in data/races/, one file per
 * race with its sources and editions; race-index.json is written from it by
 * `npm run races build`. See docs/RACE_DATA_SPEC.md.
 */
export interface Race {
  slug: string;
  name: string;
  nameJa: string;
  /** Other spellings, for the search and for names typed exactly like this. */
  aliases?: string[];
  /** Earlier official names that people still type or have in a saved plan. */
  formerNames?: string[];
  sport: Sport;
  /** Set where the sport leaves it open: ultramarathons and "other". */
  discipline?: Discipline;
  /** Ready to show: 226km, 約87–90km. Missing when nobody has recorded it. */
  distance?: string;
  country: string;
  /** Host town in the local spelling; `cityJa` is the one to show. */
  city: string;
  cityJa: string;
  /** [longitude, latitude] of about the town (GeoJSON order). */
  coords: [number, number];
  /** Set in countries with several time zones. */
  timeZone?: string;
  month: number;
  website: string;
  description?: string;
  badge?: string;
  /**
   * Set when the race is no longer held. The entry stays so that its URL keeps working, but
   * it leaves the list, the map, the suggestions and the counts (see ACTIVE_RACES).
   */
  ended?: EndedRace;
}

export interface EndedRace {
  /** What happened, in one or two sentences for the reader. */
  note: string;
  /** Page that says so. */
  source: string;
  /** Slug of the race that took its place, if there is one. */
  successor?: string;
}

/** Every entry, ended races included: for pages, URLs and matching a typed name. */
export const RACES = index as unknown as Race[];

/**
 * Races someone can still enter: for every list, map, suggestion and count. Without those in an
 * area of danger level 3 and up; level 2 stays, with a warning (lib/danger.ts).
 */
export const ACTIVE_RACES: Race[] = RACES.filter((race) => !race.ended && !isUnlisted(race));
