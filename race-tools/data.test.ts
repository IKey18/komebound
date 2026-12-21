import { existsSync, readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { todayInJapan } from '../lib/day';
import { loadRaceRecord } from '../lib/race-data/load';
import { RaceRecord } from '../lib/race-data/schema';
import { raceTimeZone } from '../lib/travel';
import { RACES } from '../lib/races';
import ISO from '../data/country-iso.json';
import PHOTOS from '../data/race-photos.json';
import { buildIndex, buildPhotos } from './build-index';
import { raceFile, readRaceFiles } from './files';
import { checkRaces } from './rules';
import { raceFileText } from './shape';

/** The real data. Nothing here depends on how old it is; `npm run races review` does. */

const files = readRaceFiles();
const { races, problems } = checkRaces(files, todayInJapan(new Date()));
const plain = (value: unknown) => JSON.parse(JSON.stringify(value));

describe('data/races', () => {
  it('has no errors', () => {
    expect(problems.filter((p) => p.level === 'error')).toEqual([]);
    expect(races).toHaveLength(files.size);
  });

  it('is saved the way `npm run races build` saves it', () => {
    for (const race of races) {
      expect(readFileSync(raceFile(race.id), 'utf8').replace(/\r\n/g, '\n'), race.id).toBe(raceFileText(race));
    }
  });

  it('matches the two files the app reads; if not, run `npm run races build`', () => {
    expect(RACES).toEqual(plain(buildIndex(races)));
    expect(PHOTOS).toEqual(plain(buildPhotos(races)));
  });

  it('still has every race that was ever published', () => {
    // Their URLs are in saved plans, bookmarks and search engines. Ended races stay as well.
    const published = `
      ironman-world-championship-kona ironman-world-championship-nice ironman-texas ironman-lake-placid
      ironman-wisconsin ironman-maryland ironman-florida ironman-arizona ironman-chattanooga ironman-california
      ironman-cozumel ironman-frankfurt ironman-hamburg ironman-copenhagen ironman-tallinn ironman-kalmar
      ironman-emilia-romagna ironman-wales ironman-switzerland ironman-vitoria ironman-lanzarote ironman-france
      ironman-austria ironman-barcelona ironman-cascais ironman-vichy ironman-les-sables-dolonne ironman-cairns
      ironman-australia ironman-western-australia ironman-new-zealand ironman-south-hokkaido ironman-malaysia
      ironman-vietnam ironman-philippines ironman-brazil ironman-south-africa berlin-marathon london-marathon
      boston-marathon nyc-marathon chicago-marathon honolulu-marathon utmb-mont-blanc hyrox-singapore
      sydney-marathon gold-coast-marathon valencia-marathon amsterdam-marathon seoul-marathon taipei-marathon
      singapore-marathon hong-kong-marathon comrades-marathon western-states-100 lavaredo-ultra-trail`;
    const missing = published.trim().split(/\s+/).filter((id) => !files.has(id));
    expect(missing).toEqual([]);
  });

  it('has a flag for every country', () => {
    for (const race of RACES) {
      const code = (ISO as Record<string, string>)[race.country];
      expect(existsSync(`public/flags/${code.toLowerCase()}.svg`), race.country).toBe(true);
    }
  });

  it('keeps the clock of places off their country’s usual time zone', () => {
    const zone = (id: string) => raceTimeZone(RACES.find((r) => r.slug === id)!);
    expect(zone('ironman-world-championship-kona')).toBe('Pacific/Honolulu');
    expect(zone('ironman-florida')).toBe('America/Chicago');
    expect(zone('ironman-arizona')).toBe('America/Phoenix');
    expect(zone('ironman-cozumel')).toBe('America/Cancun');
    expect(zone('ironman-lanzarote')).toBe('Atlantic/Canary');
    expect(zone('ironman-western-australia')).toBe('Australia/Perth');
    expect(zone('ironman-frankfurt')).toBe('Europe/Berlin');
  });

  it('can be read one race at a time', async () => {
    expect((await loadRaceRecord('ironman-malaysia'))?.name).toBe('IRONMAN Malaysia');
    expect(plain(await loadRaceRecord('lavaredo-ultra-trail'))).toEqual(files.get('lavaredo-ultra-trail') as RaceRecord);
    for (const id of ['no-such-race', '../country-iso', 'A', '']) expect(await loadRaceRecord(id), id).toBeUndefined();
  });
});
