import { describe, expect, it } from 'vitest';
import { RACE_PHOTOS } from './photos';
import { ACTIVE_RACES, RACES } from './races';
import { upcomingWithPhotos } from './upcoming';

const at = (iso: string) => upcomingWithPhotos(new Date(iso), 6);

describe('upcomingWithPhotos', () => {
  it('fills the homepage in every month, without repeating a photo', () => {
    for (let month = 1; month <= 12; month++) {
      const items = at(`2027-${String(month).padStart(2, '0')}-20T03:00:00Z`);
      expect(items).toHaveLength(6);
      expect(new Set(items.map((i) => i.photo.image)).size).toBe(6);
    }
  });

  it('starts with the next race and wraps around the year', () => {
    expect(at('2026-12-17T03:00:00Z').map((i) => i.race.month)).toEqual([1, 3, 3, 4, 4, 5]);
    expect(at('2026-11-20T03:00:00Z')[0].race.month).toBe(12);
  });

  it('keeps this month in the list until the 15th, by Japan time', () => {
    expect(at('2027-07-15T03:00:00Z')[0].race.month).toBe(7);
    // 15:30 UTC on the 15th is already the 16th in Japan.
    expect(at('2027-07-15T15:30:00Z')[0].race.month).toBe(8);
  });

  it('never offers a race that is no longer held', () => {
    const active = new Set(ACTIVE_RACES);
    for (let month = 1; month <= 12; month++) {
      const items = at(`2027-${String(month).padStart(2, '0')}-20T03:00:00Z`);
      expect(items.every((i) => active.has(i.race))).toBe(true);
    }
  });

  it('every photo belongs to a race in the directory', () => {
    const slugs = new Set(RACES.map((r) => r.slug));
    expect(Object.keys(RACE_PHOTOS).filter((slug) => !slugs.has(slug))).toEqual([]);
  });
});
