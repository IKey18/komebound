import { describe, expect, it } from 'vitest';
import { countryInfo } from '../lib/countries';
import { readRaceFiles } from './files';
import { withoutTravelFacts } from './no-travel';
import type { RaceRecord } from '../lib/race-data/schema';
import { checkRaces, findTwin } from './rules';
import { syntheticRace, syntheticRaces } from './synthetic';

const TODAY = '2026-12-21';
const EVIDENCE = { source: 'https://www.ironman.com/races/im-test', checkedOn: '2026-12-18' };

/** A faultless race at a real address, so that only the change under test is reported. */
const GOOD: RaceRecord = {
  id: 'im-test',
  name: 'IRONMAN Test',
  nameJa: 'テスト大会',
  discipline: 'triathlon',
  series: ['ironman'],
  website: 'https://www.ironman.com/im-test',
  place: { country: 'Germany', city: 'Hannover', cityJa: 'ハノーファー', coords: [9.7, 52.4] },
  month: 6,
  basics: { status: 'confirmed', ...EVIDENCE },
  events: [{ id: 'full', name: 'フルディスタンス', format: 'triathlon-full', distanceKm: 226 }],
  editions: [
    {
      year: 2027,
      dates: { status: 'confirmed', value: { start: '2027-06-13' }, ...EVIDENCE },
      registration: { status: 'confirmed', value: { state: 'open', methods: ['general'] }, ...EVIDENCE },
    },
  ],
};

interface Loose {
  [key: string]: Loose;
}
const check = (change: (race: Loose) => void) => {
  const race = structuredClone(GOOD) as unknown as Loose;
  change(race);
  return checkRaces(new Map([['im-test', race]]), TODAY).problems;
};
const set = (path: string, value: unknown) => (race: Loose) => {
  const keys = path.split('.');
  const last = keys.pop()!;
  const target = keys.reduce<Loose>((o, k) => (o[k] ??= {} as Loose), race);
  if (value === undefined) delete target[last];
  else target[last] = value as Loose;
};
const E0 = 'editions.0';
const confirmed = (value: unknown) => ({ status: 'confirmed', value, ...EVIDENCE });

describe('a race file', () => {
  it('passes when nothing is wrong', () => {
    expect(check(() => {})).toEqual([]);
  });

  it.each<[string, string, unknown, string]>([
    ['a missing field', 'name', undefined, '必須の項目が無い'],
    ['a misspelt field', 'alias', ['x'], '知らない項目'],
    ['an empty text', 'nameJa', '', '文字列ではない'],
    ['null', 'description', null, '文字列ではない'],
    ['an id for another file', 'id', 'im-other', 'ファイル名'],
    ['an id with capitals', 'id', 'IM-Test', 'IDではない'],
    ['http', 'website', 'http://www.ironman.com/', 'https のURLではない'],
    ['no address', 'website', 'www.ironman.com', 'https のURLではない'],
    ['a made-up address', 'website', 'https://race.example/', '架空のアドレス'],
    ['an unknown discipline', 'discipline', 'cycling', 'のどれかではない'],
    ['month 13', 'month', 13, '月'],
    ['an unknown status', 'basics', { status: 'sure' }, 'confirmed / reported / unverified のどれかではない'],
    ['confirmed without a source', 'basics', { status: 'confirmed' }, '必須の項目が無い'],
    ['swapped coordinates', 'place.coords', [52.4, 9.7], 'Germany の外にある'],
    ['impossible coordinates', 'place.coords', [9.7, 152.4], '緯度'],
    ['the wrong country', 'place.country', 'Italy', 'Italy の外にある'],
    ['a country without flag', 'place.country', 'Atlantis', '国旗が無い国'],
    ['an unknown time zone', 'place.timeZone', 'Europe/Hannover', 'タイムゾーン名'],
    ['a clock that does not fit', 'place.timeZone', 'Asia/Tokyo', '経度9.7が合わない'],
    ['an unknown badge', 'badge', 'XX', '表示名が無い'],
    ['no events', 'events', [], '1件以上のリスト'],
    ['a distance outside the format', 'events.0.distanceKm', 113, 'フルディスタンス の距離ではない'],
    ['an event of another discipline', 'events.0.format', 'marathon', '競技が違う'],
    ['a series without its event', 'series', ['ironman-70.3'], 'IRONMAN 70.3 に当たる種目が無い'],
    ['a day that does not exist', `${E0}.dates.value.start`, '2027-06-31', '実在する日付'],
    ['a date in another year', `${E0}.dates.value.start`, '2026-06-14', '2027年の開催なのに'],
    ['an end before the start', `${E0}.dates.value.end`, '2027-06-12', '終わりが始まりより前'],
    ['a day of an unknown event', `${E0}.dates.value.byEvent`, { half: '2027-06-13' }, '無い種目'],
    ['a check in the future', `${E0}.dates.checkedOn`, '2027-01-01', '確認日が未来'],
    ['confirmed by a news site', `${E0}.dates.source`, 'https://www.endurancesportswire.com/x', '公式でも公的機関でもない'],
    ['a look-alike of the official site', `${E0}.dates.source`, 'https://notironman.com/', '公式でも公的機関でもない'],
    ['an empty registration', `${E0}.registration.value`, {}, '中身が無い'],
    ['an unknown entry state', `${E0}.registration.value.state`, 'full', 'のどれかではない'],
    ['a closing day before the opening', `${E0}.registration.value`, { opensOn: '2027-03-01', closesOn: '2027-02-01' }, '締切が開始より前'],
    ['open although it had closed', `${E0}.registration.value`, { state: 'open', closesOn: '2026-12-01' }, '受付の日付と状態が合わない'],
    ['not yet open although it had opened', `${E0}.registration.value`, { state: 'not_yet', opensOn: '2026-12-01' }, '受付の日付と状態が合わない'],
    ['a fee without currency', `${E0}.fee`, confirmed([{ amount: 500 }]), '必須の項目が無い'],
    ['a rule that belongs to the race', `${E0}.facts`, { course: confirmed([{ text: 'x' }]) }, '知らない項目'],
    ['a rule of another discipline', `${E0}.facts`, { kit: confirmed([{ text: 'x' }]) }, 'トライアスロン には無い項目'],
    ['a rule for an unknown event', `${E0}.facts`, { cutoff: confirmed([{ text: 'x', for: { events: ['half'] } }]) }, '無い種目'],
    ['a conflict with one side', `${E0}.dates`, { status: 'conflict', claims: [{ value: { start: '2027-06-13' }, ...EVIDENCE }] }, '2つ以上の情報源'],
    ['an unknown successor', 'ended', { note: '終了した', ...EVIDENCE, successor: 'im-next' }, '無い大会'],
    ['a later date although it ended', 'ended', { note: '終了した', ...EVIDENCE }, 'その後の開催日がある'],
    ['an unknown neighbour', 'heldWith', ['im-half'], '無い大会'],
  ])('reports %s', (_, path, value, message) => {
    const errors = check(set(path, value)).filter((p) => p.level === 'error');
    expect(errors.map((p) => p.message).join('\n')).toContain(message);
  });

  it.each<[string, string, unknown, string]>([
    ['an unusual month', `${E0}.dates.value.start`, '2027-09-12', '例年の6月から離れている'],
    ['entries after the race', `${E0}.registration.value`, { state: 'open', closesOn: '2027-07-01' }, '締切が開催日より後'],
    ['an official source marked as hearsay', `${E0}.dates.status`, 'reported', 'reported'],
  ])('asks a person to look at %s', (_, path, value, message) => {
    const problems = check(set(path, value));
    expect(problems.map((p) => p.level)).toEqual(['warning']);
    expect(problems[0].message).toContain(message);
  });

  it('accepts what is unknown as long as it says so', () => {
    expect(check(set(`${E0}.dates`, undefined))).toEqual([]);
    expect(check(set(`${E0}.dates`, { status: 'unverified', value: { start: '2027-06-13' } }))).toEqual([]);
    expect(check(set(`${E0}.dates`, { status: 'none', ...EVIDENCE }))).toEqual([]);
    expect(check(set('editions', []))).toEqual([]);
  });

  it('accepts a public body as a source', () => {
    expect(check(set(`${E0}.dates.source`, 'https://www.mofa.go.jp/x'))).toEqual([]);
  });

  it('does not turn into an error by getting old', () => {
    const file = new Map([['im-test', GOOD as unknown]]);
    expect(checkRaces(file, '2031-01-01').problems).toEqual([]);
  });

  it('refuses an edition that is out of order or there twice', () => {
    const twice = check((race) => (race.editions as unknown as unknown[]).push({ year: 2027 }));
    expect(twice.map((p) => p.message).join()).toContain('重なっている');
  });

  it('survives any kind of nonsense', () => {
    for (const file of [null, 42, 'x', [], {}, { id: {} }, { ...GOOD, editions: 'x' }, { ...GOOD, place: null }, new SyntaxError('bad')]) {
      expect(checkRaces(new Map([['im-test', file as unknown]]), TODAY).problems.length).toBeGreaterThan(0);
    }
  });
});

describe('copies', () => {
  const a = syntheticRace(1);
  it('are races with the same name, however it is written', () => {
    expect(findTwin(a, syntheticRace(2, { name: a.name.toUpperCase().replace(/ /g, '-') }))?.certain).toBe(true);
    expect(findTwin(a, syntheticRace(2, { formerNames: [a.nameJa] }))?.certain).toBe(true);
  });
  it('may be races of one kind, at one place and time, or with one official page', () => {
    const near = syntheticRace(3, { events: a.events, month: a.month, place: a.place });
    expect(findTwin(a, near)).toMatchObject({ certain: false });
    expect(findTwin(a, syntheticRace(2, { website: 'https://series.example/a' }))).toBeUndefined();
    expect(findTwin({ ...a, website: 'https://series.example/a' }, syntheticRace(2, { website: 'https://series.example/a' }))).toMatchObject({ certain: false });
  });
  it('are not two races that say they share a weekend, nor one that took over from another', () => {
    const near = syntheticRace(3, { events: a.events, month: a.month, place: a.place });
    expect(findTwin({ ...a, heldWith: [near.id] }, near)).toBeUndefined();
    expect(findTwin(a, { ...near, ended: { note: '終了', source: 'https://x.example/', checkedOn: TODAY } })).toBeUndefined();
  });
});

it('lists a race in a country without travel facts, once the time zone is known', () => withoutTravelFacts('Malta', () => {
  const malta = readRaceFiles().get('malta-marathon') as RaceRecord;
  const errors = (place: RaceRecord['place']) =>
    checkRaces(new Map([[malta.id, { ...malta, place } as unknown]]), '2026-12-23').problems.filter((p) => p.level === 'error');
  expect(countryInfo('Malta')).toBeUndefined();
  expect(errors(malta.place)).toEqual([]);
  expect(errors({ ...malta.place, timeZone: undefined })).toHaveLength(1);
}));

describe('a thousand synthetic races', () => {
  const { races, problems } = checkRaces(new Map(syntheticRaces(1000).map((r) => [r.id, r as unknown])), TODAY);
  it('have nothing wrong with them but their addresses, which keeps them out of the real data', () => {
    expect(races).toHaveLength(1000);
    expect(new Set(problems.filter((p) => p.level === 'error').map((p) => p.message.split('：')[0]))).toEqual(new Set(['架空のアドレス']));
    expect(new Set(problems.map((p) => p.race)).size).toBe(1000);
    // Spread out enough that a person would not have to look through copies that are not.
    expect(problems.filter((p) => p.level === 'warning')).toEqual([]);
  });
});
