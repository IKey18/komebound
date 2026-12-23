import { describe, it, expect } from 'vitest';
import { withoutTravelFacts } from '../race-tools/no-travel';
import { countryNameJa } from './countries';
import {
  estimateFlightHours,
  findRaceByName,
  isRaceItself,
  greatCircleKm,
  hoursFromJapan,
  jetLag,
  raceTravel,
  typicalRaceDate,
} from './travel';
import { RACES } from './races';
import { buildPrepTimeline } from './prep-timeline';

const race = (slug: string) => RACES.find((r) => r.slug === slug)!;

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
    // West of Greenwich but still reached by flying west: Dublin, Reykjavik.
    expect(jetLag(-9, -6.3)).toMatchObject({ direction: 'delay' });
    expect(jetLag(-9, -21.9)).toMatchObject({ direction: 'delay' });
    expect(jetLag(0, 127)).toMatchObject({ direction: 'none' });
  });
});

describe('raceTravel', () => {
  it('uses per-race zones in multi-zone countries', () => {
    expect(raceTravel(race('ironman-world-championship-kona'), new Date()).timeZone).toBe('Pacific/Honolulu');
    expect(raceTravel(race('ironman-lanzarote'), new Date()).timeZone).toBe('Atlantic/Canary');
  });

  it('works out time and distance for a country without travel facts', () => withoutTravelFacts('Malta', () => {
    const t = raceTravel(race('malta-marathon'), new Date('2027-02-21T00:00:00Z'));
    expect(t.country).toBeUndefined();
    expect(t.timeZone).toBe('Europe/Malta');
    expect(t.distanceKm).toBeGreaterThan(9000);
    expect(countryNameJa('Malta')).toBe('マルタ');
  }));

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
    expect(findRaceByName('IRONMAN 70.3 Da Nang 2027')?.slug).toBe('ironman-70-3-da-nang');
    expect(findRaceByName('アイアンマン70.3 ケアンズ')?.slug).toBe('ironman-70-3-cairns');
    expect(findRaceByName('IRONMAN Cairns')?.slug).not.toBe('ironman-70-3-cairns');
  });

  it('tells the race itself from another event under its name', () => {
    const itself = (name: string) => isRaceItself(findRaceByName(name)!, name);
    for (const name of [
      'IRONMAN Vietnam',
      'IRONMAN Vietnam 2027 (Da Nang)',
      'IMWC',
      'IRONMAN World Championship Kona',
      'IRONMAN World Championship Nice',
      'BMW Berlin Marathon 2027',
      '第53回 ベルリンマラソン 2027年大会',
      'IRONMAN Malaysia ランカウイ',
      'Standard Chartered Singapore Marathon 2027',
    ]) {
      expect(itself(name), name).toBe(true);
    }
    for (const name of [
      'IRONMAN Vietnam 5150',
      'IRONMAN Vietnam Sprint',
      'IRONMAN Malaysia ハーフ',
      'Berlin Marathon Inline Skating',
      'UTMB Mont-Blanc OCC',
    ]) {
      expect(itself(name), name).toBe(false);
    }
  });

  it('knows every listed race by all of its names', () => {
    for (const race of RACES) {
      for (const name of [race.name, race.nameJa, ...(race.aliases ?? []), ...(race.formerNames ?? [])]) {
        const found = findRaceByName(name);
        expect(found?.slug, name).toBe(race.slug);
        expect(isRaceItself(race, name), name).toBe(true);
      }
    }
  });

  it('returns nothing for races outside the directory', () => {
    expect(findRaceByName('Okinawa Marathon')).toBeUndefined();
    expect(findRaceByName('')).toBeUndefined();
  });
});

describe('buildPrepTimeline', () => {
  it('is ordered from furthest out to after the race', () => {
    const items = buildPrepTimeline({ kind: 'road', arrivalDays: 2 });
    const days = items.map((i) => i.daysBefore);
    expect(days).toEqual([...days].sort((a, b) => b - a));
    expect(days[days.length - 1]).toBe(-1);
  });

  it('adds jet-lag advice only when the time difference matters', () => {
    const lag = jetLag(-7, 13.4);
    const withLag = buildPrepTimeline({ kind: 'triathlon', jetLag: lag, arrivalDays: 5 });
    expect(withLag.some((i) => i.title === '時差調整を始める' && i.detail.includes('後ろ倒し'))).toBe(true);
    const none = buildPrepTimeline({ kind: 'road', jetLag: jetLag(0, 127), arrivalDays: 2 });
    expect(none.some((i) => i.title === '時差調整を始める')).toBe(false);
  });

  it('puts the host country entry requirement into the 30-day item', () => {
    const items = buildPrepTimeline({ kind: 'road', arrivalDays: 2, entrySummary: 'ESTA が必要' });
    expect(items.find((i) => i.daysBefore === 30)?.detail).toContain('ESTA が必要');
  });
});
