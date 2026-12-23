import { countryInfo } from './countries';
import { plainDate } from './day';
import type { Race } from './races';

/**
 * What the foreign ministry's danger information means for a race. From level 2 ("no
 * unnecessary travel") a race stays listed with a warning, but no plan is made for it and
 * nobody is sent to book. From level 3 it leaves the lists. All of it follows from the level
 * in data/travel/, so correcting the level there is enough. A host town that nobody could match to
 * an area has no entry here: its page says that the level is not known.
 */

export interface RaceDanger {
  level: 2 | 3 | 4;
  /** The area as the ministry names it. */
  area: string;
  source: string;
  checkedOn: string;
}

export const LEVEL_WORDS = {
  1: '十分注意してください',
  2: '不要不急の渡航は止めてください',
  3: '渡航は止めてください（渡航中止勧告）',
  4: '退避してください。渡航は止めてください（退避勧告）',
} as const;

/** Where one level of 2 or higher holds for the whole country. Elsewhere it depends on the town. */
export function countryDanger(country: string | undefined): RaceDanger | undefined {
  const info = country === undefined ? undefined : countryInfo(country);
  if (!info?.danger?.whole) return undefined;
  const { whole, source, checkedOn } = info.danger;
  return { level: whole.level, area: `${info.nameJa}（${whole.area}）`, source, checkedOn };
}

export function raceDanger({ country, slug }: Pick<Race, 'country' | 'slug'>): RaceDanger | undefined {
  const danger = countryInfo(country)?.danger;
  const here = danger?.races?.[slug] ?? danger?.whole;
  return danger && here && { ...here, source: danger.source, checkedOn: danger.checkedOn };
}

/** Too dangerous to be offered in lists, on the map or as a suggestion. */
export const isUnlisted = (race: Pick<Race, 'country' | 'slug'>): boolean => (raceDanger(race)?.level ?? 0) >= 3;

export const dangerTitle = ({ level }: RaceDanger): string => `外務省の危険情報：レベル${level}「${LEVEL_WORDS[level]}」`;

export const dangerText = ({ area, checkedOn }: RaceDanger): string =>
  `対象の地域：${area}（${plainDate(checkedOn)}に確認）。この地域の大会では、遠征プランを作れません。`;
