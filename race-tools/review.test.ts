import { describe, expect, it } from 'vitest';
import type { Edition, RaceRecord } from '../lib/race-data/schema';
import { review } from './review';
import { syntheticRace } from './synthetic';

const SEEN = { source: 'https://synthetic-0001.example/', checkedOn: '2026-12-18' };
const DATES = { status: 'confirmed' as const, value: { start: '2027-06-13' }, ...SEEN };
const MISSING = 'noRules:出場資格・健康診断書・必要書類';

/** A marathon on 13 June 2027 whose rules nobody has read yet. */
const race = (edition: Partial<Edition>, over: Partial<RaceRecord> = {}): RaceRecord => {
  const base = syntheticRace(1);
  return { ...base, month: 6, editions: [{ ...base.editions[0], dates: DATES, ...edition }], ...over };
};
const of = (r: RaceRecord, today = '2026-12-21') => review([r], today).map((i) => `${i.reason}:${i.what}`).sort();

describe('what to look up next', () => {
  it('asks for the rules until somebody has read them', () => {
    expect(of(race({}))).toEqual([MISSING]);
    const none = { status: 'none' as const, ...SEEN };
    expect(of(race({ facts: { qualification: none, medical: none, documents: none } }))).toEqual([]);
  });

  it('entries go stale after a month, dates after three', () => {
    expect(of(race({}), '2027-01-17')).toEqual([MISSING]);
    expect(of(race({}), '2027-01-18')).toEqual([MISSING, 'stale:エントリー'].sort());
    expect(of(race({}), '2027-03-19')).toEqual([MISSING, 'stale:エントリー', 'stale:開催日'].sort());
  });

  it('notices that an opening or closing day has passed', () => {
    const registration = { status: 'confirmed' as const, value: { state: 'not_yet' as const, opensOn: '2027-01-10' }, ...SEEN };
    expect(of(race({ registration }))).toEqual([MISSING]);
    expect(of(race({ registration }), '2027-01-10')).toEqual([MISSING, 'overtaken:エントリー'].sort());
  });

  it('asks for the next year once the race has been held', () => {
    expect(of(race({}), '2027-06-13')).not.toContain('noEdition:開催年');
    expect(of(race({}), '2027-06-14')).toEqual(['noEdition:開催年']);
    expect(of(race({}, { editions: [] }))).toEqual(['noEdition:開催年']);
  });

  it('lists conflicts, hearsay, unsourced values and what is missing', () => {
    const { value } = DATES;
    const claims = [{ value, ...SEEN }, { value: { start: '2027-06-20' }, ...SEEN }];
    expect(of(race({ dates: { status: 'conflict', claims } }))).toContain('conflict:開催日');
    expect(of(race({ dates: { status: 'reported', value, ...SEEN } }))).toContain('thirdParty:開催日');
    expect(of(race({ dates: { status: 'unverified', value } }))).toContain('unverified:開催日');
    expect(of(race({ dates: undefined, registration: undefined }))).toEqual([MISSING, 'noDate:開催日', 'noEntry:エントリー'].sort());
    expect(of(race({ disruption: { kind: 'postponed', note: '台風', ...SEEN } }))).toContain('disrupted:開催日');
  });

  it('has nothing to say about an ended race, and puts the nearest race first', () => {
    expect(of(race({}, { ended: { note: '終了', ...SEEN } }))).toEqual([]);
    const sooner = race({ dates: { ...DATES, value: { start: '2027-02-01' } } }, { id: 'z-sooner' });
    expect(review([race({}, { id: 'a-later' }), sooner], '2026-12-21').map((i) => i.race)).toEqual(['z-sooner', 'a-later']);
  });
});
