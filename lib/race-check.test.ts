import { describe, expect, it } from 'vitest';
import { checkPlanRace, isSameVenue, isUsualMonth, raceSite } from './race-check';
import { parseDay } from './day';
import { ACTIVE_RACES, RACES } from './races';
import { COUNTRIES } from './countries';
import goldCoastPlan from '../e2e/fixtures/gold-coast.json';
import { Briefing, RaceMeta } from './types';

const SAMPLE_BRIEFING = goldCoastPlan as Briefing;
const race = (slug: string) => RACES.find((r) => r.slug === slug)!;
const plan = (raceName: string, raceMeta?: Partial<RaceMeta>): Briefing => ({
  ...SAMPLE_BRIEFING,
  raceName,
  generatedAt: '2026-12-18T03:00:00Z',
  raceMeta: raceMeta && { registrationStatus: 'unknown', ...raceMeta },
});

describe('the country picked for an unlisted race', () => {
  const check = (raceCountry: string, venue?: string) => {
    const briefing = plan('Desert Night Run', { venue });
    return checkPlanRace({ ...briefing, input: { ...briefing.input!, raceCountry } });
  };

  it('holds when the search agrees, in any spelling, or names no country', () => {
    for (const [country, venue] of [
      ['Vietnam', 'Da Lat, Vietnam'],
      ['USA', 'Moab, Utah, United States'],
      ['Hong Kong', 'Mui Wo, Hong Kong, China'],
      ['Vietnam', 'ダラット、ベトナム'],
      ['Vietnam', 'Da Lat'],
      ['Vietnam', undefined],
    ] as const) {
      expect(check(country, venue), `${country}: ${venue}`).toMatchObject({ country, issues: [] });
    }
  });

  it('recognises every country on file by its English name', () => {
    const names = new Intl.DisplayNames(['en'], { type: 'region' });
    for (const [key, { id }] of Object.entries(COUNTRIES)) {
      expect(check(key, `Town, ${names.of(id.toUpperCase())}`).country, key).toBe(key);
    }
  });

  it('is pointed out when the search finds another country, and nothing depends on it', () => {
    const found = check('Vietnam', 'Vientiane, Laos');
    expect(found.issues.map((i) => i.kind)).toEqual(['venue']);
    expect(found.issues[0].text).toContain('ベトナム');
    expect(found.country).toBeUndefined();
    expect(found.booking).toBeUndefined();
  });

  it('says nothing when it is unknown', () => {
    expect(check('unknown', 'Windhoek, Namibia')).toMatchObject({ country: undefined, issues: [] });
  });
});

describe('comparing the venue', () => {
  it('accepts the spellings a search returns', () => {
    for (const [slug, venue] of [
      ['ironman-world-championship-kona', 'Kailua-Kona, Hawaii, USA'],
      ['ironman-brazil', 'Florianopolis, Santa Catarina, Brazil'],
      ['ironman-philippines', 'Davao, Philippines'],
      ['ironman-vietnam', 'Da Nang, Vietnam'],
      ['ironman-vietnam', 'ダナン, ベトナム'],
      ['comrades-marathon', 'Durban, KwaZulu-Natal, South Africa'],
      ['singapore-marathon', 'Singapore'],
      ['nyc-marathon', 'New York, NY, USA'],
    ] as const) {
      expect(isSameVenue(race(slug), venue), `${slug}: ${venue}`).toBe(true);
    }
  });

  it('accepts every race’s own town', () => {
    for (const r of ACTIVE_RACES) expect(isSameVenue(r, `${r.city}, ${r.country}`), r.slug).toBe(true);
  });

  it('notices a move', () => {
    expect(isSameVenue(race('ironman-philippines'), 'Subic Bay, Zambales, Philippines')).toBe(false);
    expect(isSameVenue(race('ironman-south-africa'), 'Gqeberha, Eastern Cape, South Africa')).toBe(false);
    expect(isSameVenue(race('ironman-vietnam'), 'Phu Quoc, Vietnam')).toBe(false);
  });
});

describe('a plan whose facts agree', () => {
  it('shows the directory facts and searches for the host town', () => {
    const p = checkPlanRace(plan('IRONMAN Philippines', { raceDate: '2027-06-13', venue: 'Davao City, Philippines' }));
    expect(p.issues).toEqual([]);
    expect(p.booking!.query).toBe('Davao City, Philippines');
    expect(p.placeText).toContain('ダバオ');
    expect(p.travel!.jetLag?.offsetHours).toBe(-1);
  });

  it('has a booking search for every race that is still held', () => {
    for (const r of ACTIVE_RACES) {
      const { booking, issues } = checkPlanRace(plan(r.name));
      expect(issues, r.slug).toEqual([]);
      expect(booking!.query, r.slug).toMatch(/^[^–]+$/);
    }
    expect(checkPlanRace(plan('Singapore International Marathon')).booking!.query).toBe('Singapore');
  });
});

describe('a plan whose facts disagree', () => {
  it('does not guess the town: no heading, distance, time difference or booking', () => {
    const p = checkPlanRace(plan('IRONMAN Vietnam', { raceDate: '2027-05-09', venue: 'Phu Quoc, Vietnam' }));
    expect(p.issues.map((i) => i.kind)).toEqual(['venue']);
    expect(p.issues[0].text).toContain('Phu Quoc');
    expect(p.placeText).toBe('開催地は要確認');
    expect(p.booking).toBeUndefined();
    expect(p.travel!.jetLag).toBeUndefined();
    expect(p.travel!.distanceKm).toBeUndefined();
    expect(p.travel!.country).toBe(COUNTRIES.Vietnam);
  });

  it('drops the country facts too when the country differs', () => {
    const p = checkPlanRace(plan('IRONMAN Vietnam', { venue: 'Phuket, Thailand' }));
    expect(p.travel).toBeUndefined();
    expect(p.booking).toBeUndefined();
  });

  it('keeps the date that was found and says the month is unusual', () => {
    const p = checkPlanRace(plan('IRONMAN Vietnam', { raceDate: '2027-10-10', venue: 'Da Nang, Vietnam' }));
    expect(p.issues.map((i) => i.kind)).toEqual(['month']);
    expect(p.raceDay).toEqual(parseDay('2027-10-10'));
    expect(p.booking).toBeDefined();
  });

  it('allows a race to slip over the end of its month', () => {
    const berlin = race('berlin-marathon');
    expect(isUsualMonth(berlin, parseDay('2027-09-26')!)).toBe(true);
    expect(isUsualMonth(berlin, parseDay('2027-10-03')!)).toBe(true);
    expect(isUsualMonth(berlin, parseDay('2027-10-20')!)).toBe(false);
    expect(isUsualMonth(race('hong-kong-marathon'), parseDay('2026-12-28')!)).toBe(true);
  });
});

describe('races that ended, are unlisted or have no date', () => {
  it('says that an ended race is over, and offers no facts to book by', () => {
    const p = checkPlanRace(plan('IRONMAN Arizona', { venue: 'Tempe, Arizona, USA' }));
    expect(p.issues.map((i) => i.kind)).toEqual(['ended']);
    expect(p.booking).toBeUndefined();
    expect(p.travel).toBeUndefined();
  });

  it('uses the found town for an unlisted race, and nothing without one', () => {
    expect(checkPlanRace(plan('Paris Marathon', { venue: 'Paris, France' })).booking).toEqual({
      label: 'Paris, France',
      query: 'Paris, France',
    });
    expect(checkPlanRace(plan('Paris Marathon'))).toMatchObject({ booking: undefined, placeText: undefined, issues: [] });
  });

  it('never counts down to an edition that was over when the plan was made', () => {
    const p = checkPlanRace(plan('IRONMAN Vietnam', { raceDate: '2019-01-01' }));
    expect(p.raceDay).toBeNull();
    expect(p.lastRaceDay).toEqual(parseDay('2019-01-01'));
    expect(p.issues).toEqual([]);
  });

  it('takes a date as the organiser’s only when it was read on the race’s own site', () => {
    const from = (raceDateSource?: string, name = 'Berlin Marathon') =>
      checkPlanRace(plan(name, { raceDate: '2027-09-26', raceDateSource })).dateFromRaceSite;
    expect(from(new URL('/en/', race('berlin-marathon').website).href)).toBe(true);
    expect(from('https://worldsmarathons.com/berlin')).toBe(false);
    expect(from(undefined)).toBe(false);
    expect(from('https://parismarathon.example/', 'Paris Marathon')).toBe(false);
  });

  it('keeps the date of a saved plan after its race', () => {
    const old = { ...plan('IRONMAN Vietnam', { raceDate: '2025-05-11' }), generatedAt: '2025-03-01T00:00:00Z' };
    expect(checkPlanRace(old).raceDay).toEqual(parseDay('2025-05-11'));
  });
});

describe('official link', () => {
  const kona = race('ironman-world-championship-kona');
  const goldCoast = race('gold-coast-marathon');

  it('keeps the race page over a site’s front page', () => {
    expect(raceSite(kona, 'https://www.ironman.com/')).toEqual({ url: kona.website, listed: true });
    expect(raceSite(kona, 'https://www.ironman.com/races')).toEqual({ url: kona.website, listed: true });
    expect(raceSite(kona, undefined)).toEqual({ url: kona.website, listed: true });
  });

  it('takes a page inside the race’s own site over its front page, and no other site', () => {
    expect(raceSite(goldCoast, 'https://goldcoastmarathon.com.au/enter/')!.url).toBe('https://goldcoastmarathon.com.au/enter/');
    expect(raceSite(goldCoast, 'https://tickets.example.com/goldcoast')!.url).toBe(goldCoast.website);
  });

  it('marks a link that only the search found, and gives none for an ended race', () => {
    expect(raceSite(undefined, 'https://example.com/race')).toEqual({ url: 'https://example.com/race', listed: false });
    expect(raceSite(undefined, undefined)).toBeUndefined();
    expect(raceSite(race('ironman-arizona'), 'https://www.ironman.com/')).toBeUndefined();
  });
});
