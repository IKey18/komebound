import { afterEach, describe, expect, it } from 'vitest';
import type { Destination } from './travel-data/schema';
import { buildIndex } from '../travel-tools/build-index';
import { COUNTRIES } from './countries';
import { dangerText, dangerTitle, isUnlisted, raceDanger } from './danger';
import { ACTIVE_RACES, RACES } from './races';
import { upcomingWithPhotos } from './upcoming';

const race = (slug: string) => RACES.find((r) => r.slug === slug)!;

const indexed = (advisory: Partial<NonNullable<Destination['advisory']>>) => {
  const place = {
    id: 'xx', country: 'Testland', nameJa: 'テスト国', timeZone: 'UTC', basics: {}, rules: [],
    advisory: { issuer: '外務省', source: 'https://www.anzen.mofa.go.jp/', checkedOn: '2026-12-23', areas: [], ...advisory },
  } as Destination;
  return buildIndex({ places: [place], areas: {} as never, security: {} }).Testland.danger;
};

describe('races in an area of danger level 2', () => {
  it('stay listed, with the level, the area and the day it was read', () => {
    const dubai = race('dubai-marathon');
    expect(ACTIVE_RACES).toContain(dubai);
    const danger = raceDanger(dubai)!;
    expect(danger).toMatchObject({ level: 2, area: '全土' });
    expect(dangerTitle(danger)).toContain('レベル2「不要不急の渡航は止めてください」');
    expect(dangerText(danger)).toContain('遠征プランを作れません');
  });

  it('are never recommended on the home page', () => {
    for (let month = 1; month <= 12; month++) {
      const items = upcomingWithPhotos(new Date(`2027-${String(month).padStart(2, '0')}-01T03:00:00Z`), 20);
      expect(items.filter((i) => raceDanger(i.race))).toEqual([]);
    }
  });

  it('are told apart from races elsewhere in the same country', () => {
    const areas = [{ level: 2 as const, area: '国境地帯' }];
    const races = {
      border: { level: 2 as const, area: '国境地帯', basis: 'named' as const },
      capital: { level: 0 as const, area: 'そのほか', basis: 'rest' as const },
    };
    expect(Object.keys(indexed({ areas, races })!.races!)).toEqual(['border']);
    expect(raceDanger(race('chiang-mai-marathon'))).toBeUndefined();
  });

  it('are not claimed where nobody could match the town to an area', () => {
    const town = { level: 2 as const, area: '国境地帯', basis: 'unclear' as const };
    expect(indexed({ areas: [{ level: 2, area: '国境地帯' }], races: { town } })).toBeUndefined();
    expect(raceDanger(race('buriram-marathon'))).toBeUndefined();
  });

  it('are not claimed for level 1', () => {
    expect(indexed({ areas: [{ level: 1, area: '全土', whole: true }] })).toBeUndefined();
  });
});

describe('level 3 and up', () => {
  const uae = COUNTRIES.UAE;
  afterEach(() => void (COUNTRIES.UAE = uae));
  it('takes a race out of the lists, not off its page', () => {
    COUNTRIES.UAE = { ...uae, danger: { ...uae.danger!, whole: { level: 3, area: '全土' } } };
    expect(isUnlisted(race('dubai-marathon'))).toBe(true);
    expect(isUnlisted(race('muscat-marathon'))).toBe(false);
  });
});
