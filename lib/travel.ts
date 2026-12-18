import { Race, RACES } from './races';
import { RACE_COORDS } from './race-coords';
import { CountryInfo, countryInfo } from './countries';
import { Sport } from './types';

/** Races in countries that span several time zones; everything else uses the country's. */
const RACE_TIME_ZONES: Record<string, string> = {
  'ironman-world-championship-kona': 'Pacific/Honolulu',
  'honolulu-marathon': 'Pacific/Honolulu',
  'ironman-texas': 'America/Chicago',
  'ironman-wisconsin': 'America/Chicago',
  'ironman-florida': 'America/Chicago', // Panama City Beach is on Central time
  'chicago-marathon': 'America/Chicago',
  'ironman-arizona': 'America/Phoenix',
  'ironman-california': 'America/Los_Angeles',
  'western-states-100': 'America/Los_Angeles',
  'ironman-cozumel': 'America/Cancun',
  'ironman-lanzarote': 'Atlantic/Canary',
  'ironman-cairns': 'Australia/Brisbane',
  'gold-coast-marathon': 'Australia/Brisbane',
  'ironman-western-australia': 'Australia/Perth',
};

/** Narita, the usual departure point. */
const TOKYO: [number, number] = [140.39, 35.77];

export function raceTimeZone(race: Race): string | undefined {
  return RACE_TIME_ZONES[race.slug] ?? countryInfo(race.country)?.timeZone;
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
  const eastward = longitude < 0 || longitude > TOKYO[0];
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
  const coords = RACE_COORDS[race.slug] ?? race.coords;
  const distanceKm = coords ? greatCircleKm(TOKYO, coords) : undefined;
  const lag = timeZone && coords ? jetLag(hoursFromJapan(timeZone, date), coords[0]) : undefined;
  return {
    race,
    country,
    timeZone,
    distanceKm,
    flightHours: distanceKm !== undefined ? estimateFlightHours(distanceKm) : undefined,
    jetLag: lag,
    arrivalDays: lag ? recommendedArrivalDays(lag, race.sport) : 2,
  };
}

/** A date in the race's month (the 15th), for when only the month is known. */
export function typicalRaceDate(race: Race, today: Date = new Date()): Date {
  const year = race.month >= today.getMonth() + 1 ? today.getFullYear() : today.getFullYear() + 1;
  return new Date(Date.UTC(year, race.month - 1, 15, 12));
}

const normalize = (s: string) => s.toLowerCase().replace(/[\s\-–・·.]/g, '').replace(/\d{4}/g, '');
const knownNames = (race: Race) =>
  [race.name, race.nameJa, race.formerName].filter((n): n is string => Boolean(n)).map(normalize);

/**
 * Matches a free-text race name (as typed or picked in the form) to the directory, so a
 * generated plan can show the same static travel facts as the race page. Exact name match
 * first, then a directory name contained in the input ("IRONMAN Texas 2027"). Ended races are
 * matched too, so that the plan can say so.
 */
export function findRaceByName(name: string): Race | undefined {
  const target = normalize(name);
  // The directory has no half-distance races: "IRONMAN Vietnam 70.3" is not IRONMAN Vietnam.
  if (!target || /70\.3/.test(name)) return undefined;
  const exact = RACES.find((r) => knownNames(r).includes(target));
  if (exact) return exact;
  return RACES.filter((r) => knownNames(r).some((name) => target.includes(name)))
    .sort((a, b) => b.name.length - a.name.length)[0];
}
