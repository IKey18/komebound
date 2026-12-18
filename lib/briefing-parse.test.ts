import { describe, it, expect } from 'vitest';
import { cleanContent, extractBriefingJson, normalizeBriefing } from './briefing-parse';
import { SECTION_KEYS, SECTION_TITLES } from './types';

const minimal = { sections: { visa: { title: 'Visa', content: 'ビザ不要', sources: [] } } };

describe('extractBriefingJson', () => {
  it('parses bare JSON', () => {
    expect(extractBriefingJson(JSON.stringify(minimal))).toEqual(minimal);
  });

  it('parses JSON inside a code fence', () => {
    const text = 'こちらです:\n```json\n' + JSON.stringify(minimal) + '\n```';
    expect(extractBriefingJson(text)).toEqual(minimal);
  });

  it('skips preamble objects that are not the briefing', () => {
    const text = `検索します {"query": "IRONMAN"} ... 結果: ${JSON.stringify(minimal)}`;
    expect(extractBriefingJson(text)).toEqual(minimal);
  });

  it('ignores braces inside JSON strings', () => {
    const tricky = { sections: { visa: { content: 'a } b { c', sources: [] } } };
    expect(extractBriefingJson(JSON.stringify(tricky))).toEqual(tricky);
  });

  it('throws when there is no briefing object', () => {
    expect(() => extractBriefingJson('すみません、作成できません')).toThrow();
    expect(() => extractBriefingJson('{"truncated": ')).toThrow();
  });
});

describe('cleanContent', () => {
  it('strips cite tags and HTML', () => {
    expect(cleanContent('<cite index="1-2">45日間</cite>ビザ不要<b>!</b>')).toBe('45日間ビザ不要!');
  });

  it('collapses runs of blank lines', () => {
    expect(cleanContent('a\n\n\n\nb')).toBe('a\n\nb');
  });
});

const NOW = new Date('2026-12-18T03:00:00Z');
const meta = (raceMeta: Record<string, unknown>) => normalizeBriefing({ ...minimal, raceMeta }, NOW).raceMeta;

describe('normalizeBriefing', () => {
  it('fills every section, with default titles and placeholder content for missing ones', () => {
    const { sections } = normalizeBriefing(minimal);
    expect(Object.keys(sections).sort()).toEqual([...SECTION_KEYS].sort());
    expect(sections.visa.content).toBe('ビザ不要');
    expect(sections.flight.title).toBe(SECTION_TITLES.flight);
    expect(sections.flight.content).toContain('取得できませんでした');
  });

  it('drops non-http(s) source URLs and duplicates', () => {
    const { sections } = normalizeBriefing({
      sections: {
        visa: {
          content: 'x',
          sources: ['javascript:alert(1)', 'https://a.example/', 'https://a.example/', 42, 'https://b.example/'],
        },
      },
    });
    expect(sections.visa.sources).toEqual(['https://a.example/', 'https://b.example/']);
  });

  it('rejects an unsafe race website and an unknown registration status', () => {
    const raceMeta = meta({ raceWebsite: 'javascript:alert(1)', registrationStatus: 'maybe', raceDate: '2027-05-09' });
    expect(raceMeta.raceWebsite).toBeUndefined();
    expect(raceMeta.registrationStatus).toBe('unknown');
    expect(raceMeta.raceDate).toBe('2027-05-09');
  });

  it('drops a raceDate that is not YYYY-MM-DD', () => {
    const { raceMeta } = normalizeBriefing({ ...minimal, raceMeta: { raceDate: '2027年5月' } });
    expect(raceMeta.raceDate).toBeUndefined();
  });

  it.each(['2027-02-30', '2027-13-01', '2027-00-10', '9999-99-99'])('drops a raceDate that does not exist (%s)', (raceDate) => {
    const raceMeta = meta({ raceDate });
    expect(raceMeta.raceDate).toBeUndefined();
    expect(raceMeta.lastRaceDate).toBeUndefined();
  });

  it('never gives a past edition as the next one', () => {
    const old = meta({ raceDate: '2019-01-01' });
    expect(old.raceDate).toBeUndefined();
    expect(old.lastRaceDate).toBe('2019-01-01');

    const yesterday = meta({ raceDate: '2026-12-17', registrationStatus: 'completed' });
    expect(yesterday.raceDate).toBeUndefined();
    expect(yesterday).toMatchObject({ lastRaceDate: '2026-12-17', registrationStatus: 'completed' });

    expect(meta({ raceDate: '2026-12-18' }).raceDate).toBe('2026-12-18');
    expect(meta({ raceDate: '2027-05-09', lastRaceDate: '2026-05-10' }).lastRaceDate).toBeUndefined();
    expect(meta({ lastRaceDate: '2027-05-09' }).lastRaceDate).toBeUndefined();
  });

  it('does not call a race over while its date is ahead', () => {
    expect(meta({ raceDate: '2027-05-09', registrationStatus: 'completed' }).registrationStatus).toBe('unknown');
  });

  it('keeps an entry deadline only as a real day before the race', () => {
    const deadline = (registrationDeadline: unknown) =>
      meta({ raceDate: '2027-05-09', registrationDeadline }).registrationDeadline;
    expect(deadline('2027-01-08')).toBe('2027-01-08');
    expect(deadline('2027年1月8日(金)')).toBe('2027-01-08');
    for (const bad of ['1月上旬', '2027-02-30', '2027-06-01', '2026-12-01', 20270108]) expect(deadline(bad), `${bad}`).toBeUndefined();
  });

  it('works out weekdays itself', () => {
    const content = '・2027年5月9日(土)に開催\n・2027-05-07（月曜日）着\n・2027年2月30日(火)\n・5月9日(土)';
    const { sections } = normalizeBriefing({ sections: { flight: { content } } }, NOW);
    expect(sections.flight.content).toBe('・2027年5月9日(日)に開催\n・2027-05-07(金)着\n・2027年2月30日\n・5月9日(土)');
  });

  it('keeps where the date was read, as a safe link and only with a date', () => {
    const raceDateSource = 'https://example.com/race';
    expect(meta({ raceDate: '2027-05-09', raceDateSource }).raceDateSource).toBe(raceDateSource);
    expect(meta({ raceDate: '2027-05-09', raceDateSource: 'javascript:alert(1)' }).raceDateSource).toBeUndefined();
    expect(meta({ raceDate: '2019-01-01', raceDateSource }).raceDateSource).toBeUndefined();
  });

  it('keeps the venue', () => {
    expect(meta({ venue: ' Davao City, Philippines ' }).venue).toBe('Davao City, Philippines');
    expect(meta({ venue: '' }).venue).toBeUndefined();
  });

  it('keeps well-formed app items and discards malformed ones', () => {
    const { sections } = normalizeBriefing({
      sections: {
        apps: {
          content: 'アプリ',
          items: [{ name: 'Grab', purpose: '配車', ios: true, android: 'yes' }, { purpose: '名前なし' }, 'junk'],
        },
      },
    });
    expect(sections.apps.items).toEqual([{ name: 'Grab', purpose: '配車', ios: true, android: false }]);
  });

  it('rejects output with no usable section content', () => {
    expect(() => normalizeBriefing({ sections: {} })).toThrow();
    expect(() => normalizeBriefing({ sections: { visa: { content: '   ' } } })).toThrow();
  });
});
