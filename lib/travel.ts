import { Race, RACES } from './races';
import { CountryInfo, countryInfo } from './countries';
import { countryLabel } from './race-places';
import { Sport } from './types';

/** Narita, the usual departure point. */
const TOKYO: [number, number] = [140.39, 35.77];

export function raceTimeZone(race: Race): string | undefined {
  return race.timeZone ?? countryInfo(race.country)?.timeZone;
}

/** UTC offset in minutes of `timeZone` at `date` (DST-aware). */
export function utcOffsetMinutes(timeZone: string, date: Date): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(date)
    .find((p) => p.type === 'timeZoneName')?.value;
  const match = name?.match(/GMT([+-])(\d{2}):?(\d{2})?/);
  if (!match) return 0; // "GMT" alone means UTC
  const minutes = Number(match[2]) * 60 + Number(match[3] ?? 0);
  return match[1] === '-' ? -minutes : minutes;
}

/** Hours the destination is ahead of Japan at `date` (negative = behind). */
export function hoursFromJapan(timeZone: string, date: Date): number {
  return (utcOffsetMinutes(timeZone, date) - utcOffsetMinutes('Asia/Tokyo', date)) / 60;
}

export function greatCircleKm([lon1, lat1]: [number, number], [lon2, lat2]: [number, number]): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

/**
 * Rough non-stop flight time from Tokyo: cruise ~800 km/h plus ~40 min for taxi, climb
 * and approach, rounded up to the half hour (rounding to nearest made Seoul 2 h against a
 * real ~2.5 h). Real itineraries with a connection take longer; the UI labels this as a
 * direct-flight equivalent.
 */
export function estimateFlightHours(km: number): number {
  return Math.max(1, Math.ceil((km / 800 + 0.7) * 2) / 2);
}

export interface JetLag {
  /** Hours the destination is ahead of Japan (negative = behind). */
  offsetHours: number;
  /** Hours the body clock has to move; 0 when the gap is negligible. */
  shiftHours: number;
  direction: 'advance' | 'delay' | 'none';
  /** Rule of thumb: about a day per hour shifted. */
  adaptationDays: number;
}

/**
 * Which way the body clock has to move. Flying east from Japan (the Americas, Hawaii,
 * eastern Australia, New Zealand) means an earlier body clock (advance); flying west
 * (Europe, Africa, South-East Asia) means a later one (delay).
 */
export function jetLag(offsetHours: number, longitude: number): JetLag {
  const eastward = longitude < -30 || longitude > TOKYO[0];
  let shiftHours = eastward ? ((offsetHours % 24) + 24) % 24 : -offsetHours;
  if (shiftHours < 0) shiftHours = Math.abs(shiftHours); // e.g. westward but slightly ahead
  if (shiftHours > 12) shiftHours = 24 - shiftHours;
  const direction = shiftHours < 2 ? 'none' : eastward ? 'advance' : 'delay';
  return {
    offsetHours,
    shiftHours: direction === 'none' ? 0 : shiftHours,
    direction,
    adaptationDays: direction === 'none' ? 0 : Math.ceil(shiftHours),
  };
}

/** Days before race day to arrive: more for bigger time differences, +1 for bike check-in. */
export function recommendedArrivalDays(lag: JetLag, sport: Sport): number {
  const base = lag.shiftHours >= 6 ? 4 : lag.shiftHours >= 3 ? 3 : 2;
  return base + (sport === 'triathlon' ? 1 : 0);
}

export interface RaceTravel {
  race: Race;
  country?: CountryInfo;
  timeZone?: string;
  distanceKm?: number;
  flightHours?: number;
  jetLag?: JetLag;
  arrivalDays: number;
}

/** Everything static we know about getting to `race`, evaluated at `date`. */
export function raceTravel(race: Race, date: Date): RaceTravel {
  const country = countryInfo(race.country);
  const timeZone = raceTimeZone(race);
  const distanceKm = greatCircleKm(TOKYO, race.coords);
  const lag = timeZone ? jetLag(hoursFromJapan(timeZone, date), race.coords[0]) : undefined;
  return {
    race,
    country,
    timeZone,
    distanceKm,
    flightHours: estimateFlightHours(distanceKm),
    jetLag: lag,
    arrivalDays: lag ? recommendedArrivalDays(lag, race.sport) : 2,
  };
}

/** A date in the race's month (the 15th), for when only the month is known. */
export function typicalRaceDate(race: Race, today: Date = new Date()): Date {
  const year = race.month >= today.getMonth() + 1 ? today.getFullYear() : today.getFullYear() + 1;
  return new Date(Date.UTC(year, race.month - 1, 15, 12));
}

/**
 * Two names with the same key are the same name to findRaceByName. Only a year is left out:
 * the "5150" in "IRONMAN Vietnam 5150" is another distance.
 */
export const nameKey = (s: string) => s.toLowerCase().replace(/[\s\-–・·.]/g, '').replace(/(?:19|20)\d{2}/g, '');
const namesByRace = new WeakMap<Race, string[]>();
function knownNames(race: Race): string[] {
  let names = namesByRace.get(race);
  if (!names) {
    names = [race.name, race.nameJa, ...(race.formerNames ?? [])].map(nameKey);
    namesByRace.set(race, names);
  }
  return names;
}

/**
 * Matches a free-text race name (as typed or picked in the form) to the directory, so a
 * generated plan can show the same static travel facts as the race page. Exact name match
 * first, then a directory name contained in the input ("IRONMAN Texas 2027"). An alias has to
 * match exactly: it may be as short as an abbreviation. Ended races are matched too, so that
 * the plan can say so.
 */
export function findRaceByName(name: string): Race | undefined {
  const target = nameKey(name);
  if (!target) return undefined;
  const exact =
    RACES.find((r) => knownNames(r).includes(target)) ??
    RACES.find((r) => r.aliases?.some((alias) => nameKey(alias) === target));
  if (exact) return exact;
  // Half and full distance share towns and days: "IRONMAN Vietnam 70.3" is not IRONMAN Vietnam.
  const half = /70\.3/.test(name);
  return RACES.filter((r) => /70\.3/.test(r.name) === half && knownNames(r).some((name) => target.includes(name)))
    .sort((a, b) => b.name.length - a.name.length)[0];
}

/**
 * Whether `name` means `race` itself (found by findRaceByName), not another event held under its
 * name: "Berlin Marathon Inline Skating", "IRONMAN Malaysia ハーフ". The travel facts of the town
 * hold for both; the date and the conditions for starting do not. Anything left over besides
 * the year, the number of the edition and the place counts as another event, since a plan
 * without the record is safer than one with the wrong race's facts.
 */
export function isRaceItself(race: Race, name: string): boolean {
  const target = nameKey(name);
  if (race.aliases?.some((alias) => nameKey(alias) === target)) return true;
  const known = knownNames(race)
    .filter((n) => target.includes(n))
    .sort((a, b) => b.length - a.length)[0];
  if (!known) return false;
  const places = [race.city, race.cityJa, race.country, countryLabel(race)]
    .flatMap((place) => [place, ...place.split(/[,、–〜]/)])
    .map(lettersOnly)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  let rest = lettersOnly(target.replace(known, ' '));
  for (const place of places) rest = rest.replace(place, '');
  return /^(?:第\d+回|年|大会|レース|race)*$/.test(rest);
}

const lettersOnly = (s: string) => nameKey(s).replace(/[^\p{L}\p{N}]/gu, '');
