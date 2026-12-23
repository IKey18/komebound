import { describe, expect, it } from 'vitest';
import { COUNTRIES } from './countries';
import { raceDanger } from './danger';
import { namedDanger, venueDanger } from './danger-name';
import { ACTIVE_RACES } from './races';
import { findRaceByName } from './travel';

describe('namedDanger', () => {
  it.each(['Dubai Creek Striders Half', 'ドバイ ハーフマラソン', 'Ras Al Khaimah Half Marathon', 'Al-Ain Trail', 'HYROX Abu Dhabi 2027', 'オマーン・デザートマラソン', 'Wadi Rum Ultra', 'ＤＵＢＡＩ Night Run', 'アイアンマン オマーン', 'アイアンマン70.3ラス・アル・ハイマ'])(
    'stops an unlisted race whose name says where it is: %s',
    (name) => expect(namedDanger(name)).toMatchObject({ level: 2 }),
  );

  it('stops a listed race under any of its names', () => {
    expect(findRaceByName('Dubai Marathon 2027')).toBeDefined();
    expect(namedDanger('Dubai Marathon 2027')).toMatchObject({ level: 2, area: '全土' });
  });

  it('is not talked out of it by the name of a race elsewhere', () => {
    expect(findRaceByName('Berlin Marathon Dubai')?.slug).toBe('berlin-marathon');
    expect(namedDanger('Berlin Marathon Dubai')).toBeDefined();
  });

  it.each(['Jordan River Marathon', 'Roman Marathon', 'Tokyo Marathon', 'Petrarca Trail', 'アイアンマン台湾', ''])(
    'leaves other names alone: %s',
    (name) => expect(namedDanger(name)).toBeUndefined(),
  );

  it('says the same as the directory for every listed race', () => {
    for (const race of ACTIVE_RACES) {
      for (const name of [race.name, race.nameJa]) expect(namedDanger(name)?.level, name).toBe(raceDanger(race)?.level);
    }
  });

  it('covers every country at level 2 or higher by its own name', () => {
    for (const [country, { nameJa, danger }] of Object.entries(COUNTRIES)) {
      if (danger?.whole) for (const venue of [country, nameJa]) expect(venueDanger(`Somewhere, ${venue}`), venue).toBeDefined();
    }
  });
});

describe('venueDanger', () => {
  it('reads the country at the end', () => {
    expect(venueDanger('Aqaba, Jordan')).toMatchObject({ level: 2 });
    expect(venueDanger('Berlin, Germany')).toBeUndefined();
    expect(venueDanger(undefined)).toBeUndefined();
  });
});
