import { countryInfo } from './countries';
import { parseDay, todayInJapan } from './day';
import { classifySources } from './plan-view';
import { searchKey } from './race-filter';
import { countryLabel, placeLabel } from './race-places';
import { Race } from './races';
import { findRaceByName, RaceTravel, raceTravel, typicalRaceDate } from './travel';
import { Briefing } from './types';

/**
 * Puts a plan (what the search found) next to the directory (what we keep by hand). Neither
 * wins by default: where they disagree the reader is told, and nothing that depends on the
 * disputed fact is shown. No React, so it can be unit tested.
 */

export interface RaceIssue {
  /** date and entry: the search against the race database (lib/race-facts.ts). */
  kind: 'ended' | 'venue' | 'month' | 'date' | 'entry';
  title: string;
  text: string;
}

export interface PlanRace {
  /** The directory entry this plan is about, if the race is listed. */
  race?: Race;
  raceDay: Date | null;
  /** Read on the race's own site, as far as the directory knows it. Otherwise: "check it". */
  dateFromRaceSite: boolean;
  /** The edition before, when that is the only date there is. */
  lastRaceDay: Date | null;
  /** Host town for the heading; undefined when nothing says where it is. */
  placeText?: string;
  /**
   * Where to look for flights and hotels. Undefined unless the host town is settled, so that
   * nobody is sent to book in the wrong one.
   */
  booking?: { label: string; query: string };
  /** For an unlisted race: the country the traveller picked, unless the search says otherwise. */
  country?: string;
  /** Static facts that still hold. Distance and time difference go when the town is in doubt. */
  travel?: RaceTravel;
  issues: RaceIssue[];
}

/* ---------- Comparing places ---------- */

/** Long enough to mean a town: "NY" is also inside "Germany". */
const meaningful = (key: string) => key.length >= (/[^\x00-\x7f]/.test(key) ? 2 : 4);

/** Towns of the entry: "Durban – Pietermaritzburg" is two, "Kona, Hawaii" is Kona. */
function townKeys(race: Race): string[] {
  const local = race.city.split(',')[0].split('–');
  return [...local, ...race.cityJa.split('〜')].map(searchKey).filter(meaningful);
}

/** Whether `venue`, written as "Town, Region, Country", is the town in the directory. */
export function isSameVenue(race: Race, venue: string): boolean {
  const found = searchKey(venue);
  const town = searchKey(venue.split(/[,、]/)[0]);
  return townKeys(race).some((key) => found.includes(key) || (meaningful(town) && key.includes(town)));
}

const COUNTRY_NAMES: Record<string, string[]> = {
  USA: ['USA', 'US', 'United States', 'United States of America'],
  UK: ['UK', 'United Kingdom', 'England', 'Wales', 'Scotland'],
  'South Korea': ['South Korea', 'Korea', 'Republic of Korea'],
};

function isSameCountry(race: Race, venue: string): boolean {
  const last = searchKey(venue.split(/[,、]/).at(-1) ?? '');
  return [...(COUNTRY_NAMES[race.country] ?? [race.country]), countryLabel(race)].some((n) => searchKey(n) === last);
}

/**
 * Whether `venue` names another country than the one the traveller picked. Any part may match:
 * "Hong Kong, China" is Hong Kong. A town alone says nothing about the country.
 */
function isElsewhere(country: string, venue: string): boolean {
  const parts = venue.split(/[,、]/).map(searchKey).filter(Boolean);
  const info = countryInfo(country);
  if (parts.length < 2 || !info) return false;
  const spellings = ['en', 'ja'].map((l) => new Intl.DisplayNames([l], { type: 'region' }).of(info.id.toUpperCase()) ?? '');
  const names = [country, info.nameJa, ...(COUNTRY_NAMES[country] ?? []), ...spellings].map(searchKey);
  return !parts.some((part) => names.includes(part));
}

/** "Calella, Spain": the spelling booking sites know. */
function bookingQuery(race: Race): string {
  const town = race.city.split('–')[0].trim();
  return town === race.country ? town : `${town}, ${race.country}`;
}

/* ---------- Comparing dates ---------- */

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** A week's slack: a race on the last weekend of a month slips into the next one now and then. */
export function isUsualMonth(race: Race, raceDay: Date): boolean {
  return [-WEEK, 0, WEEK].some((shift) => new Date(raceDay.getTime() + shift).getUTCMonth() + 1 === race.month);
}

/* ---------- The plan ---------- */

const NOON = 12 * 60 * 60 * 1000;

export function checkPlanRace(briefing: Briefing): PlanRace {
  const meta = briefing.raceMeta;
  const found = parseDay(meta?.raceDate);
  // Plans saved before this was checked on the server may give a past edition as the next one.
  const over = found !== null && found < parseDay(todayInJapan(new Date(briefing.generatedAt)))!;
  const raceDay = over ? null : found;
  const race = findRaceByName(briefing.raceName);
  const dates = {
    raceDay,
    dateFromRaceSite: classifySources([meta?.raceDateSource], race?.website)[0]?.kind === 'race',
    lastRaceDay: over ? found : parseDay(meta?.lastRaceDate),
  };
  const venue = meta?.venue;

  if (!race) {
    const chosen = briefing.input?.raceCountry;
    const country = chosen && countryInfo(chosen) ? chosen : undefined;
    if (country && venue && isElsewhere(country, venue)) {
      return {
        ...dates,
        placeText: '開催地は要確認',
        issues: [
          {
            kind: 'venue',
            title: '開催国の情報が一致していません',
            text: `検索では「${venue}」、入力した開催国は「${countryInfo(country)!.nameJa}」です。名前の似た別の大会かもしれません。公式サイトで確認してください。確認できるまで、入国条件と予約の検索は表示しません。`,
          },
        ],
      };
    }
    return { ...dates, country, placeText: venue, booking: venue ? { label: venue, query: venue } : undefined, issues: [] };
  }

  if (race.ended) {
    return {
      race,
      ...dates,
      placeText: placeLabel(race),
      issues: [{ kind: 'ended', title: 'この大会は開催を終了しています', text: race.ended.note }],
    };
  }

  const issues: RaceIssue[] = [];
  const full = raceTravel(race, raceDay ? new Date(raceDay.getTime() + NOON) : typicalRaceDate(race));
  const moved = venue !== undefined && !isSameVenue(race, venue);

  if (moved) {
    issues.push({
      kind: 'venue',
      title: '開催地の情報が一致していません',
      text: `検索では「${venue}」、大会一覧の登録では「${placeLabel(race)}」です。どちらが正しいか、公式サイトで確認してください。確認できるまで、時差・移動時間・予約の検索は表示しません。`,
    });
  }
  if (raceDay && !isUsualMonth(race, raceDay)) {
    issues.push({
      kind: 'month',
      title: '開催月が例年と違います',
      text: `検索では${raceDay.getUTCFullYear()}年${raceDay.getUTCMonth() + 1}月、大会一覧の登録では${race.month}月です。日程の逆算には検索で見つかった日を使っています。公式サイトで確認してください。`,
    });
  }

  return {
    race,
    ...dates,
    placeText: moved ? '開催地は要確認' : placeLabel(race),
    booking: moved ? undefined : { label: race.cityJa, query: bookingQuery(race) },
    travel: !moved
      ? full
      : // Entry rules, money and plugs depend on the country only.
        isSameCountry(race, venue)
        ? { race, country: full.country, arrivalDays: 3 }
        : undefined,
    issues,
  };
}

/* ---------- The official link ---------- */

const isFrontPage = (url: string) => new URL(url).pathname.replace(/\/$/, '') === '';
const host = (url: string) => new URL(url).hostname.replace(/^www\./, '');

/**
 * The page to check dates and entry on. The directory's link is checked by hand, so it wins
 * over whatever the search called official, except when ours is only the front page of the
 * race's own site and the search found a page inside it (an entry page, say).
 */
export function raceSite(race: Race | undefined, found: string | undefined): { url: string; listed: boolean } | undefined {
  if (!race || race.ended) return found && !race ? { url: found, listed: false } : undefined;
  const deeper = found && isFrontPage(race.website) && !isFrontPage(found) && host(found) === host(race.website);
  return { url: deeper ? found : race.website, listed: true };
}
