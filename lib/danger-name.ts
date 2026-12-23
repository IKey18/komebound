import { COUNTRIES } from './countries';
import { raceDanger, RaceDanger } from './danger';
import { RACES } from './races';
import { findRaceByName } from './travel';

/**
 * The danger level behind a name somebody typed, or a venue the search found. A listed race is
 * looked up as such; for anything else all there is to go by are the words. Finding nothing here
 * does not mean that the place is safe, only that nobody has checked it: say so.
 */

/**
 * Other names for countries that data/travel/ puts at level 2 or higher everywhere, and their
 * towns that hold races. `venueOnly`: also a river and a given name, so not enough in a race's name.
 */
const PLACES: Record<string, { names: string[]; venueOnly?: string[] }> = {
  UAE: {
    names: ['United Arab Emirates', 'Emirates', 'Dubai', 'ドバイ', 'Abu Dhabi', 'アブダビ', 'Sharjah', 'シャルジャ', 'Ras Al Khaimah', 'ラスアルハイマ', 'Fujairah', 'フジャイラ', 'Al Ain', 'アルアイン'],
  },
  Oman: { names: ['Muscat', 'マスカット', 'Salalah', 'サラーラ'] },
  Jordan: { names: ['Amman', 'アンマン', 'Petra', 'ペトラ', 'Aqaba', 'アカバ', 'Wadi Rum', 'ワディラム'], venueOnly: ['Jordan'] },
};

const plain = (s: string) =>
  s.normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/[\s\-_・·.,、]+/g, ' ').trim();

/**
 * Whole words in Latin letters ("Oman" is not in "Roman"). Japanese has no spaces to go by, so
 * only the start is checked: "アンマン" is not in "アイアンマン".
 */
function mentions(text: string, name: string): boolean {
  const [t, n] = [plain(text), plain(name)];
  if (!n) return false;
  return (
    /^[\x00-\x7f]+$/.test(n)
      ? new RegExp(`(?<![a-z0-9])${n.replace(/ /g, ' ?')}(?![a-z0-9])`)
      : new RegExp(`(?<![ァ-ヶー])${[...n.replace(/ /g, '')].join(' ?')}`)
  ).test(t);
}

function dangerInText(text: string, isVenue: boolean): RaceDanger | undefined {
  for (const [country, { nameJa, danger }] of Object.entries(COUNTRIES)) {
    if (!danger?.whole) continue;
    const { names = [], venueOnly = [] } = Object.hasOwn(PLACES, country) ? PLACES[country] : {};
    const all = [country, nameJa, ...names].filter((name) => isVenue || !venueOnly.includes(name));
    if (!all.some((name) => mentions(text, name))) continue;
    const { level, area } = danger.whole;
    return { level, area: `${nameJa}（${area}）`, source: danger.source, checkedOn: danger.checkedOn };
  }
  // Countries where only some areas are at level 2: the host towns that were matched to one.
  for (const race of RACES) {
    const danger = COUNTRIES[race.country]?.danger?.races?.[race.slug] && raceDanger(race);
    if (danger && [race.city.split(',')[0], race.cityJa].some((town) => mentions(text, town))) return danger;
  }
  return undefined;
}

/** For a race name as typed. */
export function namedDanger(raceName: string): RaceDanger | undefined {
  const listed = findRaceByName(raceName);
  return (listed && raceDanger(listed)) ?? dangerInText(raceName, false);
}

/** For a host town and country found by the search. */
export const venueDanger = (venue: string | undefined): RaceDanger | undefined =>
  venue ? dangerInText(venue, true) : undefined;
