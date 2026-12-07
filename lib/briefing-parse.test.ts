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
    const { raceMeta } = normalizeBriefing({
      ...minimal,
      raceMeta: { raceWebsite: 'javascript:alert(1)', registrationStatus: 'maybe', raceDate: '2027-05-09' },
    });
    expect(raceMeta.raceWebsite).toBeUndefined();
    expect(raceMeta.registrationStatus).toBe('unknown');
    expect(raceMeta.raceDate).toBe('2027-05-09');
  });

  it('drops a raceDate that is not YYYY-MM-DD', () => {
    const { raceMeta } = normalizeBriefing({ ...minimal, raceMeta: { raceDate: '2027年5月' } });
    expect(raceMeta.raceDate).toBeUndefined();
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
