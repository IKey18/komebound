import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { RACES } from '../lib/races';
import type { Destination, Rule } from '../lib/travel-data/schema';
import { indexText, readTravel, TravelData } from './files';
import { reviewTravel } from './review';
import { checkTravel } from './rules';
import { markSeen, travelLinks } from './seen';

const TODAY = '2026-12-23';
const PAGE = 'https://www.anzen.mofa.go.jp/info/pcsafetymeasure_007.html';
const rule = (change: Partial<Rule> = {}): Rule => ({
  id: 'visa', topic: 'visa', short: 'ビザ不要', text: 'ビザは要らない。', for: { passports: ['日本'] },
  status: 'confirmed', source: PAGE, checkedOn: '2026-12-20', ...change,
});
const data = (rules: Rule[], change: Partial<Destination> = {}): TravelData => ({
  places: [{ id: 'th', country: 'Thailand', nameJa: 'タイ', timeZone: 'Asia/Bangkok', basics: {}, rules, ...change }],
  areas: {} as TravelData['areas'],
  security: {},
});
const errors = (d: TravelData) => checkTravel(d, [], TODAY).filter((p) => p.level === 'error').map((p) => p.message);
const reasons = (rules: Rule[], today = TODAY) => reviewTravel(data(rules), today).map((i) => i.reason);

describe('the data in the repository', () => {
  const real = readTravel();
  it('has no mistakes', () => {
    expect(checkTravel(real, RACES, TODAY).filter((p) => p.level === 'error')).toEqual([]);
  });
  it('matches the index the pages read', () => {
    expect(readFileSync('data/travel-index.json', 'utf8').replaceAll('\r\n', '\n')).toBe(indexText(real));
  });
  it('covers every country with a race', () => {
    const known = new Set(real.places.map((p) => p.country));
    expect(RACES.filter((r) => !r.ended && !known.has(r.country))).toEqual([]);
  });
});

describe('mistakes', () => {
  it('lets a faultless rule through', () => expect(errors(data([rule()]))).toEqual([]));
  it.each([
    ['no source', rule({ source: undefined }), '出典が無い'],
    ['a site that is not official', rule({ source: 'https://visa-help.example.com/' }), '公的機関のページではない'],
    ['a look-alike place to apply', rule({ topic: 'authorisation', apply: 'https://esta-apply.com/' }), '公式と確かめていない申請先'],
    ['nobody named', rule({ for: { passports: [] } }), 'どの国籍の人の決まりか'],
    ['a visa rule for everybody', rule({ for: { passports: 'any' } }), '国籍で分かれないことは無い'],
    ['an end before the start', rule({ from: '2027-02-01', until: '2027-01-01' }), '終わりが始まりより前'],
    ['a check in the future', rule({ checkedOn: '2027-01-01' }), '確認日が未来'],
    ['an airport rule in a country file', rule({ topic: 'liquids', for: { passports: 'any' } }), '保安検査の決まりは'],
  ])('finds %s', (_, bad, message) => {
    expect(errors(data([bad])).join()).toContain(message);
  });
  it('finds two answers for one passport, but not one that follows the other', () => {
    expect(errors(data([rule(), rule({ id: 'b' })])).join()).toContain('ビザの決まりが2つ');
    expect(errors(data([rule({ until: '2027-02-28' }), rule({ id: 'b', from: '2027-03-01' })]))).toEqual([]);
  });
  it('asks about a race country without a file, and a town without an area', () => {
    const races = [{ slug: 'a', country: 'Atlantis' }, { slug: 'b', country: 'Thailand' }];
    const advisory: Destination['advisory'] = {
      issuer: '外務省', source: PAGE, checkedOn: '2026-12-20', areas: [{ level: 2, area: '国境地帯' }, { level: 1, area: '南部' }],
    };
    const found = checkTravel(data([rule()], { advisory }), races, TODAY).map((p) => p.message).join();
    expect(found).toContain('渡航情報のファイルが無い');
    expect(found).toContain('開催地の地域が書かれていない：b');
  });
});

describe('what to check next', () => {
  it('finds what has expired, ends or starts soon', () => {
    expect(reasons([rule({ until: '2026-12-01' })])).toContain('expired');
    expect(reasons([rule({ until: '2027-02-01' })])).toContain('ending');
    expect(reasons([rule({ from: '2027-01-15' })])).toContain('starting');
    expect(reasons([rule()])).toEqual([]);
  });
  it('finds what is overdue, hearsay, or on an old page, and a missing visa rule', () => {
    expect(reasons([rule()], '2027-04-01')).toEqual(['overdue']);
    expect(reasons([rule({ status: 'reported' })])).toEqual(['reported']);
    expect(reasons([rule({ pageUpdatedOn: '2024-01-01' })])).toEqual(['oldPage']);
    expect(reasons([])).toEqual(['noVisa']);
  });
  it('looks at "has not started" sooner than at other entry rules', () => {
    expect(reasons([rule(), rule({ id: 'etias', topic: 'authorisation', status: 'none' })], '2027-01-25')).toEqual(['overdue']);
  });
});

describe('reading a page again', () => {
  it('moves the day of everything read on it, and nothing else', () => {
    const d = data([rule(), rule({ id: 'x', source: 'https://www.mofa.go.jp/', topic: 'passport' })]);
    expect(markSeen(d, PAGE, TODAY)).toEqual(['タイ']);
    expect(d.places[0].rules.map((r) => r.checkedOn)).toEqual([TODAY, '2026-12-20']);
  });
  it('lists each address once', () => {
    expect([...travelLinks(data([rule(), rule({ id: 'b' })]))]).toEqual([[PAGE, ['タイ']]]);
  });
});
