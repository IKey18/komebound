import { describe, expect, it } from 'vitest';
import {
  activeFilters,
  BADGE_LABELS,
  countOptions,
  EMPTY_QUERY,
  endedMatches,
  matchesText,
  parseQuery,
  RaceQuery,
  regionOf,
  relaxations,
  searchRaces,
  toQueryString,
} from './race-filter';
import { ACTIVE_RACES, RACES } from './races';
import { raceTravel, typicalRaceDate } from './travel';

const NOW = new Date('2026-12-17T03:00:00Z');
const hours = (r: (typeof RACES)[number]) => raceTravel(r, typicalRaceDate(r, NOW)).flightHours ?? 99;
const search = (q: Partial<RaceQuery>) => searchRaces({ ...EMPTY_QUERY, ...q }, NOW, hours);
const text = (q: string) => ACTIVE_RACES.filter((r) => matchesText(r, q)).map((r) => r.slug);

describe('directory data', () => {
  // Everything else about the data is checked in race-tools/data.test.ts.
  it('every race has a region and a known badge', () => {
    for (const race of RACES) {
      expect(regionOf(race), race.slug).toBeDefined();
      if (race.badge) expect(BADGE_LABELS[race.badge], race.slug).toBeTruthy();
    }
  });
});

describe('text search', () => {
  it('finds races by the Japanese country name', () => {
    expect(text('ドイツ')).toEqual(ACTIVE_RACES.filter((r) => r.country === 'Germany').map((r) => r.slug));
    expect(text('韓国')).toEqual(ACTIVE_RACES.filter((r) => r.country === 'South Korea').map((r) => r.slug));
    expect(text('英国')).toEqual(text('イギリス'));
  });

  it('finds races by place, in either language', () => {
    expect(text('ハワイ')).toEqual(expect.arrayContaining(['honolulu-marathon', 'ironman-world-championship-kona']));
    expect(text('ダナン')).toEqual(expect.arrayContaining(['ironman-vietnam', 'ironman-70-3-da-nang']));
    expect(text('Kona')).toEqual(['ironman-world-championship-kona']);
  });

  it('ignores kana type, width, case, spacing, dots and accents', () => {
    for (const q of ['ベルリン', 'べるりん', 'ﾍﾞﾙﾘﾝ', 'BERLIN', ' berlin ']) expect(text(q), q).toEqual(['berlin-marathon', 'hyrox-berlin']);
    expect(text('アイアンマンジャパン')).toEqual(['ironman-south-hokkaido']);
    expect(text('ヴァレンシア')).toEqual(['valencia-marathon', 'ironman-70-3-valencia']);
    expect(text("d'ampezzo")).toEqual(text('dampezzo'));
  });

  it('needs every word to match', () => {
    const both = text('スペイン マラソン');
    expect(both).toContain('valencia-marathon');
    expect(both).toEqual(text('スペイン').filter((slug) => text('マラソン').includes(slug)));
    expect(both.length).toBeLessThan(text('スペイン').length);
    expect(text('スペイン　マラソン')).toEqual(both);
  });

  it('tells Austria and Australia apart, and returns nothing for an unknown race', () => {
    expect(text('オーストリア')).toEqual(ACTIVE_RACES.filter((r) => r.country === 'Austria').map((r) => r.slug));
    expect(text('架空の大会')).toEqual([]);
  });
});

describe('races that moved or ended', () => {
  it('filters by the month and town they are held in now', () => {
    const october = search({ months: [10] }).map((r) => r.slug);
    expect(october).toContain('ironman-australia');
    expect(october).not.toContain('ironman-philippines');
    expect(text('ダバオ')).toEqual(expect.arrayContaining(['ironman-philippines', 'ironman-70-3-davao']));
    expect(text('スービック')).toEqual([]);
    expect(text('モッセルベイ')).toEqual(['ironman-south-africa']);
  });

  it('leaves ended races out of every result and count, but can still name them', () => {
    const slugs = search({}).map((r) => r.slug);
    expect(slugs).toHaveLength(ACTIVE_RACES.length);
    for (const ended of ['ironman-world-championship-nice', 'ironman-arizona']) expect(slugs).not.toContain(ended);
    expect(text('arizona')).not.toContain('ironman-arizona');
    expect(endedMatches('arizona').map((r) => r.slug)).toEqual(['ironman-arizona']);
    expect(endedMatches('ベルリン')).toEqual([]);
    expect(endedMatches(' ')).toEqual([]);
  });

  it('still finds a renamed race by its old name', () => {
    expect(text('Standard Chartered Singapore')).toEqual(['singapore-marathon']);
  });
});

describe('filters and sorting', () => {
  it('combines groups with AND and values in a group with OR', () => {
    const found = search({ sports: ['marathon'], months: [9, 10] });
    expect(found.map((r) => r.slug)).toEqual(expect.arrayContaining(['amsterdam-marathon', 'berlin-marathon', 'chicago-marathon']));
    expect(found.every((r) => [9, 10].includes(r.month))).toBe(true);
    expect(found).toHaveLength(search({ sports: ['marathon'], months: [9] }).length + search({ sports: ['marathon'], months: [10] }).length);
  });

  it('sorts the soonest first, treating this month as over after the 15th', () => {
    const months = search({}).map((r) => r.month);
    expect(months[0]).toBe(1);
    expect(months.at(-1)).toBe(12);
    const early = searchRaces(EMPTY_QUERY, new Date('2026-12-10T03:00:00Z'), hours);
    expect(early[0].month).toBe(12);
  });

  it('sorts by flight time from Japan', () => {
    const found = search({ sort: 'near' });
    expect(found[0].country).toBe('Japan');
    const km = found.map((r) => hours(r));
    expect(km).toEqual([...km].sort((a, b) => a - b));
    expect(found.find((r) => r.country !== 'Japan')!.country).toBe('South Korea');
  });

  it('option counts match what picking the option returns', () => {
    const base: RaceQuery = { ...EMPTY_QUERY, sports: ['marathon'], regions: ['europe'] };
    const counts = countOptions(base);
    for (let m = 1; m <= 12; m++) {
      expect(counts.months[m] ?? 0, `${m}`).toBe(search({ ...base, months: [m] }).length);
    }
    expect(counts.sports.triathlon).toBe(search({ ...base, sports: ['triathlon'] }).length);
    expect(counts.regions.asia).toBe(search({ ...base, regions: ['asia'] }).length);
  });

  it('lists applied conditions and drops one at a time', () => {
    const query: RaceQuery = { ...EMPTY_QUERY, q: 'ドイツ', sports: ['marathon'], months: [9, 10] };
    const chips = activeFilters(query);
    expect(chips.map((c) => c.label)).toEqual(['「ドイツ」', 'マラソン', '9月', '10月']);
    expect(chips[2].without).toEqual({ ...query, months: [10] });
  });

  it('an empty result suggests only changes that find something', () => {
    const query: RaceQuery = { ...EMPTY_QUERY, q: 'ソウル', months: [9] };
    expect(search(query)).toEqual([]);
    expect(relaxations(query).map((r) => [r.key, r.count])).toEqual([
      ['months', text('ソウル').length],
      ['q', ACTIVE_RACES.filter((r) => r.month === 9).length],
    ]);
  });
});

describe('URL state', () => {
  it('round-trips', () => {
    const query: RaceQuery = {
      q: 'ドイツ berlin & more',
      sports: ['marathon', 'hyrox'],
      months: [9, 10],
      regions: ['europe'],
      sort: 'near',
      view: 'map',
    };
    expect(parseQuery(new URLSearchParams(toQueryString(query)))).toEqual(query);
    expect(toQueryString(EMPTY_QUERY)).toBe('');
    expect(toQueryString({ ...EMPTY_QUERY, months: [9, 10] })).toBe('month=9,10');
  });

  it('drops unknown values', () => {
    const query = parseQuery(new URLSearchParams('sport=golf,marathon,marathon&month=0,13,x,9&region=toString,asia&sort=price&view=3d'));
    expect(query).toEqual({ ...EMPTY_QUERY, sports: ['marathon'], months: [9], regions: ['asia'] });
  });
});
