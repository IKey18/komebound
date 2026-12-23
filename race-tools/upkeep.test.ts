import { describe, expect, it } from 'vitest';
import type { RaceRecord } from '../lib/race-data/schema';
import { readRaceFiles } from './files';
import { planImport } from './import';
import { handChecks } from './manual';
import { withoutTravelFacts } from './no-travel';
import { byPage, review } from './review';
import { addDays, interval } from './schedule';
import { seenPatch } from './seen';
import { syntheticRace } from './synthetic';
import { workload } from './workload';

const TODAY = '2026-12-23';
const PAGE = 'https://calendar.example/2027';
const reported = (id: string, start: string): RaceRecord => {
  const base = syntheticRace(1);
  const dates = { status: 'reported' as const, value: { start }, source: PAGE, checkedOn: '2026-12-01' };
  return { ...base, id, name: id, month: Number(start.slice(5, 7)), editions: [{ ...base.editions[0], dates }] };
};

describe('when to look again', () => {
  it('looks at entries more often as the race comes near, and hardly once they have closed', () => {
    expect(interval('registration', '2027-04-01', TODAY)).toBe(30);
    expect(interval('registration', '2027-11-01', TODAY)).toBe(90);
    expect(interval('registration', '2027-04-01', TODAY, { state: 'sold_out' })).toBe(120);
  });

  it('looks at dates less often while the race is far away, but not when none is known', () => {
    expect(interval('dates', '2027-04-01', TODAY)).toBe(90);
    expect(interval('dates', '2027-11-01', TODAY)).toBe(180);
    expect(interval('dates', undefined, TODAY)).toBe(90);
  });
});

describe('what to read first', () => {
  it('puts what stands on one page together', () => {
    const items = review([reported('one', '2027-06-13'), reported('two', '2027-06-20')], TODAY);
    const page = byPage(items).find((p) => p.url === PAGE);
    expect(page?.items.map((i) => i.race).sort()).toEqual(['one', 'two']);
  });

  it('asks once for a country without travel facts, however many races it has', () => withoutTravelFacts('Belgium', () => {
    const inBelgium = (id: string) => {
      const race = reported(id, '2027-06-13');
      return { ...race, place: { ...race.place, country: 'Belgium', timeZone: 'Europe/Brussels' } };
    };
    const items = review([inBelgium('one'), inBelgium('two')], TODAY).filter((i) => i.reason === 'noCountry');
    expect(items).toHaveLength(1);
  }));
});

describe('nothing has changed', () => {
  const race = reported('one', '2027-06-13');

  it('only moves the day it was checked', () => {
    const patch = seenPatch(race, TODAY, { fields: new Set(['dates']) });
    expect(patch).toEqual({
      id: 'one',
      editions: [{ year: 2027, dates: { status: 'reported', value: { start: '2027-06-13' }, source: PAGE, checkedOn: TODAY } }],
    });
  });

  it('confirms hearsay on an official page, and refuses any other page', () => {
    const patch = seenPatch(race, TODAY, { fields: new Set(['dates']), official: race.website });
    expect(patch?.editions?.[0]?.dates).toMatchObject({ status: 'confirmed', source: race.website });
    expect(() => seenPatch(race, TODAY, { official: PAGE })).toThrow('公式でも公的機関でもない');
  });

  it('finds what was read on a page', () => {
    expect(seenPatch(race, TODAY, { page: PAGE })?.editions).toHaveLength(1);
    expect(seenPatch(race, TODAY, { page: 'https://elsewhere.example/' })).toBeUndefined();
  });

  it('goes through an import as a recheck, for a real race', () => {
    const files = readRaceFiles();
    const real = files.get('ironman-70-3-nice') as RaceRecord;
    const later = addDays(TODAY, 40);
    const patch = seenPatch(real, later, { fields: new Set(['dates']) });
    const plan = planImport('seen.json', JSON.stringify([patch]), files, later);
    expect(plan.errors).toEqual([]);
    expect(plan.changes.map((c) => c.kind)).toEqual(['recheck']);
  });
});

it('lists for a person only what no official page has said', () => {
  const own = reported('one', '2027-06-13');
  const { text, races, facts } = handChecks([own, syntheticRace(2)], TODAY);
  expect([races, facts]).toEqual([1, 1]);
  for (const part of ['one', '開催日', '2027-06-13', PAGE, own.website]) expect(text).toContain(part);
});

it('the schedule asks for less than reading everything at fixed intervals', () => {
  const races = Array.from({ length: 60 }, (_, n) => syntheticRace(n));
  const [mine, fixed] = (['schedule', 'fixed'] as const).map((policy) => workload(races, 60, TODAY, policy));
  expect(mine.rechecks).toBeLessThan(fixed.rechecks);
  expect(mine.newEditions).toBe(5);
});
