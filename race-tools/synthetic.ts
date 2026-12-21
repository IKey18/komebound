import { FORMATS, FormatId, RaceRecord } from '../lib/race-data/schema';

/**
 * Races that do not exist, for tests and for trying out how the app copes with many. Their
 * addresses end in .example, which the checks refuse in data/races/.
 */

/** [country, city, in Japanese, longitude, latitude, time zone where the country has several] */
const TOWNS: [string, string, string, number, number, string?][] = [
  ['Japan', 'Tokyo', '東京', 139.7, 35.7],
  ['Germany', 'Hannover', 'ハノーファー', 9.7, 52.4],
  ['USA', 'Denver', 'デンバー', -105, 39.7, 'America/Denver'],
  ['USA', 'Atlanta', 'アトランタ', -84.4, 33.7, 'America/New_York'],
  ['France', 'Lyon', 'リヨン', 4.8, 45.8],
  ['Spain', 'Madrid', 'マドリード', -3.7, 40.4],
  ['Italy', 'Florence', 'フィレンツェ', 11.3, 43.8],
  ['Australia', 'Melbourne', 'メルボルン', 145, -37.8],
  ['New Zealand', 'Christchurch', 'クライストチャーチ', 172.6, -43.5],
  ['Brazil', 'Brasilia', 'ブラジリア', -47.9, -15.8],
  ['South Africa', 'Bloemfontein', 'ブルームフォンテーン', 26.2, -29.1],
  ['Sweden', 'Orebro', 'エレブルー', 15.2, 59.3],
  ['South Korea', 'Daejeon', '大田', 127.4, 36.3],
  ['Malaysia', 'Kuala Lumpur', 'クアラルンプール', 101.7, 3.9],
  ['Vietnam', 'Hanoi', 'ハノイ', 105.8, 21.3],
  ['UK', 'Birmingham', 'バーミンガム', -1.9, 52.5],
];
const KINDS: FormatId[] = ['triathlon-half', 'marathon', 'trail-ultra', 'hyrox', 'triathlon-full', 'half-marathon'];

export const SOURCE = 'https://official.example/';

/** The n-th made-up race, confirmed on 2026-12-18 and held in 2027. Always the same for an n. */
export function syntheticRace(n: number, over: Partial<RaceRecord> = {}): RaceRecord {
  const [country, city, cityJa, lon, lat, timeZone] = TOWNS[n % TOWNS.length];
  const round = Math.floor(n / TOWNS.length);
  // 25 spots around each town, at least 50 km apart, so that neighbours are not taken for copies.
  const spot = round % 25;
  const offset = [((spot % 5) - 2) * 0.9, (Math.floor(spot / 5) - 2) * 0.6];
  const format = KINDS[n % KINDS.length];
  const { discipline, label, km } = FORMATS[format];
  const month = ((n * 5) % 12) + 1;
  const id = `synthetic-${String(n).padStart(4, '0')}`;
  const evidence = { status: 'confirmed', source: `https://${id}.example/2027`, checkedOn: '2026-12-18' } as const;
  return {
    id,
    name: `Synthetic ${city} ${label} No.${n}`,
    nameJa: `架空の${cityJa}大会 ${n}番`,
    discipline,
    website: `https://${id}.example/`,
    place: {
      country,
      city: `${city} ${round + 1}`,
      cityJa: `${cityJa}${round + 1}`,
      coords: [lon + offset[0], lat + offset[1]].map((v) => Math.round(v * 100) / 100) as [number, number],
      ...(timeZone && { timeZone }),
    },
    month,
    basics: evidence,
    description: `${cityJa}の街と郊外を走る、実在しない大会。件数が増えたときの動作を確かめるためのデータ${n}。`,
    events: [{ id: 'main', name: label, format, ...(km && { distanceKm: Math.ceil(km[0]) + (format === 'trail-ultra' ? n % 100 : 0) }) }],
    editions: [
      {
        year: 2027,
        dates: { ...evidence, value: { start: `2027-${String(month).padStart(2, '0')}-14` } },
        registration: { ...evidence, value: { state: 'open', methods: ['general'] } },
        pages: { race: evidence.source },
      },
    ],
    ...over,
  };
}

export const syntheticRaces = (count: number): RaceRecord[] => Array.from({ length: count }, (_, n) => syntheticRace(n));
