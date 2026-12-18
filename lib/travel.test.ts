import { describe, it, expect } from 'vitest';
import {
  estimateFlightHours,
  findRaceByName,
  greatCircleKm,
  hoursFromJapan,
  jetLag,
  raceTravel,
  typicalRaceDate,
} from './travel';
import { RACES } from './races';
import { RACE_COORDS } from './race-coords';
import { COUNTRIES } from './countries';
import { buildPrepTimeline } from './prep-timeline';

const race = (slug: string) => RACES.find((r) => r.slug === slug)!;

describe('directory data', () => {
  it('every race has coordinates, country info and a valid time zone', () => {
    for (const r of RACES) {
      expect(RACE_COORDS[r.slug] ?? r.coords, r.slug).toBeDefined();
      expect(COUNTRIES[r.country], r.country).toBeDefined();
      const t = raceTravel(r, new Date('2027-06-15T00:00:00Z'));
      expect(t.timeZone, r.slug).toBeDefined();
      expect(() => new Intl.DateTimeFormat('en', { timeZone: t.timeZone })).not.toThrow();
    }
  });

  it('slugs are unique and official sites are https', () => {
    expect(new Set(RACES.map((r) => r.slug)).size).toBe(RACES.length);
    for (const r of RACES) expect(r.website, r.slug).toMatch(/^https:\/\//);
  });
});

/** Rough country boxes [west, south, east, north]: enough to catch a swapped or stale point. */
const BOXES: Record<string, [number, number, number, number]> = {
  Philippines: [116, 4, 127, 21],
  'South Africa': [16, -35, 33, -22],
  Japan: [122, 24, 146, 46],
  France: [-5, 41, 10, 51],
  Austria: [9, 46, 17, 49],
  Australia: [113, -44, 154, -10],
  Brazil: [-74, -34, -34, 5],
  Singapore: [103.5, 1.1, 104.1, 1.5],
};

describe('races whose details were corrected in December 2026', () => {
  it.each([
    ['ironman-france', 9, 'Nice'],
    ['ironman-austria', 6, 'Klagenfurt'],
    ['ironman-australia', 10, 'Port Macquarie'],
    ['ironman-philippines', 6, 'Davao City'],
    ['ironman-brazil', 6, 'Florianopolis'],
    ['ironman-south-africa', 4, 'Mossel Bay'],
    ['hong-kong-marathon', 1, 'Hong Kong'],
    ['hyrox-singapore', 5, 'Singapore'],
  ])('%s is in month %i at %s', (slug, month, city) => {
    expect(race(slug)).toMatchObject({ month, city });
  });

  it('month label and number agree everywhere', () => {
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (const r of RACES) expect(r.monthLabel, r.slug).toBe(labels[r.month - 1]);
  });

  it('map points lie in the country they belong to', () => {
    for (const r of RACES) {
      const box = BOXES[r.country];
      if (!box) continue;
      const [lon, lat] = (RACE_COORDS[r.slug] ?? r.coords)!;
      expect(lon >= box[0] && lon <= box[2] && lat >= box[1] && lat <= box[3], `${r.slug} ${lon},${lat}`).toBe(true);
    }
  });

  it('the clock at each race fits its longitude', () => {
    const winter = new Date('2027-01-15T00:00:00Z');
    for (const r of RACES) {
      const [lon] = (RACE_COORDS[r.slug] ?? r.coords)!;
      const utcOffset = hoursFromJapan(raceTravel(r, winter).timeZone!, winter) + 9;
      expect(Math.abs(utcOffset - lon / 15), r.slug).toBeLessThan(3.1);
    }
  });

  it('an ended race says so, with a source, and points at a race that is still held', () => {
    const ended = RACES.filter((r) => r.ended);
    expect(ended.map((r) => r.slug).sort()).toEqual(['ironman-arizona', 'ironman-world-championship-nice']);
    for (const r of ended) {
      expect(r.ended!.note.length).toBeGreaterThan(10);
      expect(r.ended!.source).toMatch(/^https:\/\//);
      if (r.ended!.successor) expect(race(r.ended!.successor).ended).toBeUndefined();
    }
  });
});

describe('hoursFromJapan', () => {
  it('follows daylight saving time', () => {
    expect(hoursFromJapan('America/New_York', new Date('2027-07-01T00:00:00Z'))).toBe(-13);
    expect(hoursFromJapan('America/New_York', new Date('2027-01-15T00:00:00Z'))).toBe(-14);
    expect(hoursFromJapan('Europe/Berlin', new Date('2027-09-26T00:00:00Z'))).toBe(-7);
    expect(hoursFromJapan('Australia/Sydney', new Date('2027-08-29T00:00:00Z'))).toBe(1);
    expect(hoursFromJapan('Australia/Sydney', new Date('2027-12-01T00:00:00Z'))).toBe(2);
  });

  it('handles half-hour zones and Japan itself', () => {
    expect(hoursFromJapan('Asia/Kolkata', new Date('2027-01-01T00:00:00Z'))).toBe(-3.5);
    expect(hoursFromJapan('Asia/Tokyo', new Date())).toBe(0);
  });
});

describe('distance and flight time', () => {
  it('estimates Tokyo to Honolulu at roughly 6,100 km / 8.5 h', () => {
    const km = greatCircleKm([140.39, 35.77], [-157.86, 21.31]);
    expect(km).toBeGreaterThan(5900);
    expect(km).toBeLessThan(6300);
    expect(estimateFlightHours(km)).toBe(8.5);
  });

  it('rounds short hops up: Tokyo to Seoul is about 2.5 h', () => {
    const km = greatCircleKm([140.39, 35.77], [126.98, 37.57]);
    expect(estimateFlightHours(km)).toBe(2.5);
  });
});

describe('jetLag', () => {
  it('Europe means delaying the body clock', () => {
    expect(jetLag(-7, 13.4)).toMatchObject({ direction: 'delay', shiftHours: 7 });
  });
  it('the US east coast means advancing it', () => {
    expect(jetLag(-13, -74)).toMatchObject({ direction: 'advance', shiftHours: 11 });
  });
  it('Hawaii is a 5-hour advance', () => {
    expect(jetLag(-19, -157.9)).toMatchObject({ direction: 'advance', shiftHours: 5 });
  });
  it('ignores a gap of an hour or less', () => {
    expect(jetLag(-1, 103.8)).toMatchObject({ direction: 'none', shiftHours: 0 });
    expect(jetLag(0, 127)).toMatchObject({ direction: 'none' });
  });
});

describe('raceTravel', () => {
  it('uses per-race zones in multi-zone countries', () => {
    expect(raceTravel(race('ironman-world-championship-kona'), new Date()).timeZone).toBe('Pacific/Honolulu');
    expect(raceTravel(race('ironman-lanzarote'), new Date()).timeZone).toBe('Atlantic/Canary');
  });

  it('asks a triathlete to arrive earlier for a long-haul race', () => {
    const t = raceTravel(race('ironman-frankfurt'), new Date('2027-06-27T00:00:00Z'));
    expect(t.jetLag?.direction).toBe('delay');
    expect(t.arrivalDays).toBe(5);
  });
});

describe('typicalRaceDate', () => {
  it('picks the next occurrence of the race month', () => {
    const today = new Date('2026-12-08T00:00:00Z');
    expect(typicalRaceDate(race('berlin-marathon'), today).toISOString().slice(0, 7)).toBe('2027-09');
    expect(typicalRaceDate(race('honolulu-marathon'), today).toISOString().slice(0, 7)).toBe('2026-12');
  });
});

describe('findRaceByName', () => {
  it('matches names as picked, typed, or with a year', () => {
    expect(findRaceByName('Berlin Marathon')?.slug).toBe('berlin-marathon');
    expect(findRaceByName('berlin marathon')?.slug).toBe('berlin-marathon');
    expect(findRaceByName('IRONMAN Texas 2027')?.slug).toBe('ironman-texas');
    expect(findRaceByName('ゴールドコーストマラソン')?.slug).toBe('gold-coast-marathon');
  });

  it('prefers the most specific directory name', () => {
    expect(findRaceByName('IRONMAN World Championship Nice')?.slug).toBe('ironman-world-championship-nice');
  });

  it('knows former names, and does not take a half for the full distance', () => {
    expect(findRaceByName('Standard Chartered Singapore Marathon 2027')?.slug).toBe('singapore-marathon');
    expect(findRaceByName('IRONMAN 70.3 Vietnam')).toBeUndefined();
    expect(findRaceByName('IRONMAN Vietnam 70.3')).toBeUndefined();
  });

  it('returns nothing for races outside the directory', () => {
    expect(findRaceByName('Okinawa Marathon')).toBeUndefined();
    expect(findRaceByName('')).toBeUndefined();
  });
});

describe('buildPrepTimeline', () => {
  it('is ordered from furthest out to after the race', () => {
    const items = buildPrepTimeline({ sport: 'marathon', arrivalDays: 2 });
    const days = items.map((i) => i.daysBefore);
    expect(days).toEqual([...days].sort((a, b) => b - a));
    expect(days[days.length - 1]).toBe(-1);
  });

  it('adds jet-lag advice only when the time difference matters', () => {
    const lag = jetLag(-7, 13.4);
    const withLag = buildPrepTimeline({ sport: 'triathlon', jetLag: lag, arrivalDays: 5 });
    expect(withLag.some((i) => i.title === '時差調整を始める' && i.detail.includes('後ろ倒し'))).toBe(true);
    const none = buildPrepTimeline({ sport: 'marathon', jetLag: jetLag(0, 127), arrivalDays: 2 });
    expect(none.some((i) => i.title === '時差調整を始める')).toBe(false);
  });

  it('puts the host country entry requirement into the 30-day item', () => {
    const items = buildPrepTimeline({ sport: 'marathon', arrivalDays: 2, entrySummary: 'ESTA が必要' });
    expect(items.find((i) => i.daysBefore === 30)?.detail).toContain('ESTA が必要');
  });
});
