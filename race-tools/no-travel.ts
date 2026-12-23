import { COUNTRIES, NAMES_ONLY } from '../lib/countries';

/** For tests: runs `test` as if nobody had made a travel file for `country`. */
export async function withoutTravelFacts(country: string, test: () => void | Promise<void>): Promise<void> {
  const info = COUNTRIES[country];
  delete COUNTRIES[country];
  NAMES_ONLY[country] = info.nameJa;
  try {
    await test();
  } finally {
    COUNTRIES[country] = info;
    delete NAMES_ONLY[country];
  }
}
