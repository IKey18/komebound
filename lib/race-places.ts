import { countryInfo } from './countries';
import { Race } from './races';

export function countryLabel(race: Pick<Race, 'country'>): string {
  return countryInfo(race.country)?.nameJa ?? race.country;
}

/** 「ドイツ・ベルリン」, or just 「香港」 where the two are the same. */
export function placeLabel(race: Race): string {
  const country = countryLabel(race);
  return race.cityJa === country ? country : `${country}・${race.cityJa}`;
}
