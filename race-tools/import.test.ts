import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Fact, RaceRecord } from '../lib/race-data/schema';
import { parseCsv, patchesFromCsv } from './csv';
import { raceFile, readRaceFiles, writeIndex, writeRace } from './files';
import { applyImport, ImportOptions, planImport, undoImport } from './import';
import { mergeFact, mergeRace, RacePatch, same } from './merge';
import { syntheticRace } from './synthetic';

const TODAY = '2026-12-21';
const SITE = 'https://synthetic-0001.example';
const seen = (checkedOn: string, source = `${SITE}/2027`) => ({ source, checkedOn });
const yes = (value: unknown, checkedOn = '2026-12-18', source?: string): Fact<unknown> => ({
  status: 'confirmed',
  value,
  ...seen(checkedOn, source),
});

describe('a fact meets another reading of it', () => {
  const old = yes('A');
  const kindOf = (incoming: Fact<unknown>, current: Fact<unknown> = old) => {
    const verdict = mergeFact(current, incoming);
    return !verdict ? 'same' : 'keep' in verdict ? 'kept' : verdict.kind;
  };

  it('a newer look at the same site counts', () => {
    expect(kindOf(yes('B', '2026-12-20'))).toBe('update');
    expect(kindOf(yes('B', '2026-12-20', `${SITE}/news`))).toBe('update');
    expect(kindOf(yes('A', '2026-12-20'))).toBe('recheck');
    expect(kindOf({ status: 'none', ...seen('2026-12-20') })).toBe('update');
  });

  it('confirmed facts are not replaced by anything weaker or older', () => {
    expect(kindOf({ status: 'reported', value: 'B', ...seen('2026-12-20', 'https://news.example/') })).toBe('kept');
    expect(kindOf({ status: 'unverified', value: 'B' })).toBe('kept');
    expect(kindOf(yes('B', '2026-12-01'))).toBe('kept');
    expect(kindOf({ status: 'unverified', value: 'B' }, { status: 'none', ...seen('2026-12-18') })).toBe('kept');
  });

  it('but they replace anything weaker', () => {
    expect(kindOf(yes('A'), { status: 'unverified', value: 'A' })).toBe('recheck');
    const hearsay: Fact<unknown> = { status: 'reported', value: 'A', ...seen('2026-12-18', 'https://news.example/') };
    expect(kindOf(yes('B', '2026-12-01'), hearsay)).toBe('update');
  });

  it('two sources of the same weight that disagree are both written down', () => {
    const other = yes('B', '2026-12-20', 'https://www.mofa.go.jp/x');
    const verdict = mergeFact(old, other) as { take: Fact<unknown>; kind: string };
    expect(verdict.kind).toBe('conflict');
    expect(verdict.take).toMatchObject({ status: 'conflict', claims: [{ value: 'A' }, { value: 'B' }] });
    // Until a person decides, nothing settles it, and the same import changes nothing more.
    expect(kindOf(other, verdict.take)).toBe('same');
    expect(kindOf(yes('C', '2026-12-21'), verdict.take)).toBe('kept');
    // The same site on the same day cannot have changed.
    expect(kindOf(yes('B'))).toBe('conflict');
  });

  it('"there is none" and "there is one" are not settled by date across sites', () => {
    expect(kindOf({ status: 'none', ...seen('2026-12-20', 'https://www.mofa.go.jp/x') })).toBe('kept');
  });

  it('what brings nothing new changes nothing', () => {
    expect(kindOf(old)).toBe('same');
    expect(kindOf(yes('A', '2026-12-01'))).toBe('same');
    expect(kindOf({ status: 'unverified', value: 'A' })).toBe('same');
    expect(same({ a: 1, b: [{ c: 2 }], d: undefined }, { b: [{ c: 2 }], a: 1 })).toBe(true);
  });
});

describe('a race meets an import', () => {
  const race = syntheticRace(1);
  const merge = (patch: Partial<RacePatch>, replace: string[] = []) =>
    mergeRace(race, { id: race.id, ...patch } as RacePatch, new Set(replace));

  it('fills gaps and adds editions and events without touching the rest', () => {
    const { race: next, changes } = merge({
      organizer: 'Example Sports',
      aliases: ['S1'],
      events: [{ id: 'half', name: 'ハーフ', format: 'half-marathon' }],
      editions: [{ year: 2026 }, { year: 2027, facts: { cutoff: yes([{ text: '6時間' }]) as never } }],
    });
    expect(changes.map((c) => `${c.kind} ${c.at}`)).toEqual([
      'add organizer',
      'add aliases',
      'add events.half',
      'add editions.2026',
      'add editions.2027.facts.cutoff',
    ]);
    expect(next.editions.map((e) => e.year)).toEqual([2026, 2027]);
    expect(next.editions[1].dates).toEqual(race.editions[0].dates);
    expect(race.editions).toHaveLength(1);
  });

  it('does not overwrite, unless the field is named', () => {
    const patch = { name: 'Renamed', place: { city: 'Elsewhere' }, month: 3 };
    const kept = merge(patch);
    expect(kept.race).toEqual(race);
    expect(kept.changes.map((c) => `${c.kind} ${c.at}`)).toEqual(['kept name', 'kept place.city', 'kept month']);
    const { race: next } = merge(patch, ['name', 'city']);
    expect(next).toMatchObject({ name: 'Renamed', month: race.month });
    expect(next.place).toMatchObject({ city: 'Elsewhere', coords: race.place.coords });
  });

  it('does not confirm the basics with a page that says something else', () => {
    const basics = { status: 'confirmed', ...seen('2026-12-21') } as const;
    expect(merge({ basics }).race.basics).toEqual(basics);
    expect(merge({ basics, name: 'Renamed' }).race.basics).toEqual(race.basics);
    expect(merge({ basics, name: 'Renamed' }, ['name']).race.basics).toEqual(basics);
  });

  it('does not confirm a distance with a page that gives another', () => {
    const check = { status: 'confirmed', ...seen('2026-12-21') } as const;
    expect(merge({ events: [{ id: 'main', check }] }).race.events[0].check).toEqual(check);
    expect(merge({ events: [{ id: 'main', distanceKm: 42.4, check }] }).race.events).toEqual(race.events);
  });

  it('never deletes', () => {
    const { race: next, changes } = merge({ events: [], editions: [], aliases: [] });
    expect({ ...next, aliases: undefined }).toEqual({ ...race, aliases: undefined });
    expect(changes.filter((c) => c.kind !== 'add')).toEqual([]);
  });

  it('records the end of a race with its source', () => {
    const ended = { note: '2026年が最後', ...seen('2026-12-21') };
    expect(merge({ ended }).race.ended).toEqual(ended);
  });
});

describe('CSV', () => {
  it('reads quotes, commas and line breaks the way spreadsheets write them', () => {
    expect(parseCsv('\uFEFFid,name\r\n1,"a, ""b""\nc"\r\n\r\n2,\r\n')).toEqual([
      ['id', 'name'],
      ['1', 'a, "b"\nc'],
      ['2', ''],
    ]);
    expect(() => parseCsv('id\n"1')).toThrow('引用符');
  });

  const read = (header: string, row: string, known?: RaceRecord) => patchesFromCsv(`${header}\n${row}`, () => known);

  it('calls a fact confirmed only when the page is the organiser’s', () => {
    const race = syntheticRace(1);
    const dates = (source: string) => {
      const row = `${race.id},2027,2027-06-14,${source},2026-12-18`;
      return (read('id,year,start,source,checkedOn', row, race).patches[0].patch as RaceRecord).editions[0].dates;
    };
    expect(dates(`${SITE}/x`)!.status).toBe('confirmed');
    expect(dates('https://news.example/x')!.status).toBe('reported');
    expect(read('id,year,start', `${race.id},2027,2027-06-14`, race).patches[0].patch).toMatchObject({
      editions: [{ dates: { status: 'unverified' } }],
    });
  });

  it('keeps "none" and "not announced" apart from "not known"', () => {
    const race = syntheticRace(1);
    const row = `${race.id},2027,未発表,なし,,${SITE}/,2026-12-18`;
    const { patches } = read('id,year,start,medical,cutoff,source,checkedOn', row, race);
    expect((patches[0].patch as RaceRecord).editions[0]).toEqual({
      year: 2027,
      dates: { status: 'none', ...seen('2026-12-18', `${SITE}/`) },
      facts: { medical: { status: 'none', ...seen('2026-12-18', `${SITE}/`) } },
    });
    expect(read('id,year,medical', `${race.id},2027,なし`, race).errors[0].message).toContain('公式の source が要る');
  });

  it.each([
    ['id,nmae', 'x,y', '知らない列：nmae'],
    ['name', 'x', 'id の列が無い'],
    ['id,month', 'x,June', 'month が数字ではない'],
    ['id,lon', 'x,12', 'lon と lat'],
    ['id,start', 'x,2027-01-01', 'year が要る'],
    ['id,source', 'x,https://a.example/', 'source と checkedOn'],
    ['id,source,checkedOn', 'x,a.example,2026-12-18', 'URLではない'],
    ['id,distanceKm', 'x,42', 'event か format'],
    ['id', 'x,y', '列が多い'],
  ])('says what is wrong with %s / %s', (header, row, message) => {
    expect(read(header, row).errors.map((e) => e.message).join()).toContain(message);
  });
});

describe('an import into a folder', () => {
  const real = (n: number) => `https://www.ironman.com/synthetic-${n}`;
  const bare = { basics: { status: 'unverified' as const }, editions: [] };
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'races-'));
    const races = [1, 2, 3].map((n) => syntheticRace(n, { website: real(n), ...bare }));
    races.forEach((race) => writeRace(race, root));
    writeIndex(races, root);
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  const ID = 'synthetic-0001';
  const index = () => readFileSync(path.join(root, 'data', 'race-index.json'), 'utf8');
  const snapshot = () => JSON.stringify([...readRaceFiles(root)]) + index();
  const plan = (name: string, text: string, options?: ImportOptions) =>
    planImport(name, text, readRaceFiles(root), TODAY, options);
  const dates = { ...yes({ start: '2027-06-13' }, '2026-12-18', 'https://www.ironman.com/x') };
  const ENTRY = JSON.stringify([
    { id: ID, editions: [{ year: 2027, dates }] },
    syntheticRace(40, { website: real(40), ...bare }),
  ]);

  it('plans without writing, writes, changes nothing the second time, and can be taken back', () => {
    const before = snapshot();
    const first = plan('new.json', ENTRY);
    expect(first.errors).toEqual([]);
    expect(first.records.map((r) => r.id)).toEqual([ID, 'synthetic-0040']);
    expect(snapshot()).toBe(before);

    applyImport(first, 'C:/somewhere/new.json', new Date('2026-12-21T00:00:00Z'), root);
    expect(snapshot()).not.toBe(before);
    expect(index()).toContain('synthetic-0040');

    const again = plan('new.json', ENTRY);
    expect(again.changes).toEqual([]);
    expect(again.records).toEqual([]);

    expect(undoImport(root)).toMatchObject({ edited: [], log: { file: 'new.json' } });
    expect(snapshot()).toBe(before);
    expect(undoImport(root)).toBeUndefined();
  });

  it('is not taken back over a later edit', () => {
    applyImport(plan('new.json', ENTRY), 'new.json', new Date(), root);
    const file = raceFile(ID, root);
    writeFileSync(file, readFileSync(file, 'utf8').replace('"month"', '"tagline": "edited",\n  "month"'));
    const edited = snapshot();
    expect(undoImport(root)?.edited).toEqual([ID]);
    expect(snapshot()).toBe(edited);
  });

  it.each<[string, string, string, string]>([
    ['broken JSON', 'x.json', '[{', 'JSONとして読めない'],
    ['nothing', 'x.json', '[]', '取り込むものが無い'],
    ['an entry without id', 'x.json', '[{"name":"x"}]', 'id 必須の項目が無い'],
    ['an unknown field', 'x.json', `[{"id":"${ID}","nmae":"x"}]`, 'nmae 知らない項目'],
    ['a new race without the required fields', 'x.json', '[{"id":"new-race","name":"New"}]', 'nameJa 必須の項目が無い'],
    [
      'a day that does not exist',
      'x.csv',
      `id,year,start,source,checkedOn\n${ID},2027,2027-02-30,https://www.ironman.com/x,2026-12-18`,
      '実在する日付',
    ],
    ['made-up addresses', 'x.json', JSON.stringify(syntheticRace(50)), '架空のアドレス'],
    [
      'a race that has the name of another',
      'x.json',
      JSON.stringify(syntheticRace(40, { name: syntheticRace(2).name })),
      '同じ名前',
    ],
    ['null in place of an entry', 'x.json', '[null]', 'オブジェクトではない'],
  ])('writes nothing for %s', (_, name, text, message) => {
    const found = plan(name, text);
    expect(found.errors.join('\n')).toContain(message);
    expect(() => applyImport(found, name, new Date(), root)).toThrow();
  });

  it('stops at a race that looks like one on file until a person says it is another', () => {
    const { place, month, events, discipline } = syntheticRace(1);
    const half = syntheticRace(40, { website: real(40), ...bare, place, month, events, discipline });
    const text = JSON.stringify(half);
    expect(plan('x.json', text).errors.join()).toContain('同じ大会かもしれない');
    const confirmed = plan('x.json', text, { distinct: new Set(['synthetic-0040']) });
    expect(confirmed.errors).toEqual([]);
    expect(confirmed.warnings.map((w) => w.message).join()).toContain('重複かもしれない');
  });

  it('follows the import only in the fields that are named', () => {
    const text = JSON.stringify({ id: ID, name: 'Renamed', month: 3 });
    expect(plan('x.json', text).records).toEqual([]);
    const [renamed] = plan('x.json', text, { replace: new Set(['name']) }).records;
    expect(renamed).toMatchObject({ name: 'Renamed', month: syntheticRace(1).month });
  });
});

describe('the examples in the specification', () => {
  // Compared with the real data, so on a day no earlier than its last check.
  const LAST_CHECK = [...readRaceFiles().values()]
    .flatMap((race) => [...JSON.stringify(race).matchAll(/"checkedOn":"([\d-]+)"/g)].map((m) => m[1]))
    .reduce((a, b) => (a > b ? a : b), TODAY);
  const example = (name: string) =>
    planImport(name, readFileSync(`race-tools/examples/${name}`, 'utf8'), readRaceFiles(), LAST_CHECK);

  it.each(['races.csv', 'races.json'])('%s is valid except for its made-up addresses', (name) => {
    const { errors, records } = example(name);
    expect(errors.filter((e) => !e.includes('架空のアドレス'))).toEqual([]);
    expect(records.length).toBeGreaterThan(0);
  });

  it('the table gives each kind of certainty', () => {
    const { records } = example('races.csv');
    const edition = (id: string) => records.find((r) => r.id === id)!.editions[0];
    expect(edition('example-half-sabah')).toMatchObject({
      dates: { status: 'confirmed' },
      facts: { cutoff: { status: 'confirmed' }, medical: { status: 'none' } },
    });
    expect(edition('example-trail-nagano')).toMatchObject({
      dates: { status: 'none' },
      registration: { value: { state: 'not_yet', methods: ['qualification', 'lottery'], opensOn: '2027-01-15' } },
    });
    expect(edition('example-marathon-hannover')).toMatchObject({ dates: { status: 'reported' } });
  });
});
