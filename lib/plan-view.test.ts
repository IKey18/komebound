import { describe, expect, it } from 'vitest';
import {
  classifySources,
  contentLines,
  criticalItems,
  isMissing,
  parseDay,
  shortDate,
  stepProgress,
  unverifiedCount,
  withEntryDeadline,
} from './plan-view';
import { normalizeBriefing } from './briefing-parse';
import { buildPrepTimeline } from './prep-timeline';
import { SAMPLE_BRIEFING } from './sample';
import { COUNTRIES } from './countries';
import { RACES } from './races';
import { raceTravel } from './travel';

const goldCoast = RACES.find((r) => r.slug === 'gold-coast-marathon')!;
const travel = raceTravel(goldCoast, new Date('2027-07-04T12:00:00Z'));

describe('section text', () => {
  it('splits bullets, headings and plain lines', () => {
    expect(contentLines('・直行便はなし\n【サプリ】\n**注意**\n1. 申請する\n本文').map((l) => [l.type, l.text])).toEqual([
      ['bullet', '直行便はなし'],
      ['heading', 'サプリ'],
      ['heading', '注意'],
      ['bullet', '申請する'],
      ['text', '本文'],
    ]);
  });

  it('marks only the lines that say they are unconfirmed', () => {
    const lines = contentLines('・時間・料金は未確認。公式で要確認。\n・事前に地図で確認しておく。\n・確認できませんでした');
    expect(lines.map((l) => l.unverified)).toEqual([true, false, true]);
    expect(unverifiedCount(SAMPLE_BRIEFING.sections.flight)).toBeGreaterThan(0);
  });

  it('recognises the placeholder the parser writes for a missing section', () => {
    const { sections } = normalizeBriefing({ sections: { visa: { title: 'ビザ', content: '・不要' } } });
    expect(isMissing(sections.visa)).toBe(false);
    expect(isMissing(sections.flight)).toBe(true);
    expect(isMissing(undefined)).toBe(true);
  });
});

describe('sources', () => {
  const kind = (url: string) => classifySources([url], goldCoast.website)[0].kind;

  it('tells public bodies and the organiser from everyone else', () => {
    expect(kind('https://immi.homeaffairs.gov.au/visas')).toBe('government');
    expect(kind('https://www.gov.uk/guidance')).toBe('government');
    expect(kind('https://www.mofa.go.jp/')).toBe('government');
    expect(kind('https://travel-europe.europa.eu/')).toBe('government');
    expect(kind('https://goldcoastmarathon.com.au/enter/')).toBe('race');
  });

  it('does not trust names that only sound official', () => {
    for (const url of [
      'https://www.australianvisaonline.com/eta',
      'https://australiaeta.info/',
      'https://gov.au.example.com/',
      'https://esta-gov.com/',
      'https://notgoldcoastmarathon.com.au/',
    ]) {
      expect(kind(url), url).toBe('other');
    }
  });

  it('counts every official link in the country data as a public body', () => {
    for (const [country, info] of Object.entries(COUNTRIES)) {
      expect(kind(info.entry.url), `${country} ${info.entry.url}`).toBe('government');
    }
  });

  it('puts official sources first, drops unsafe ones and duplicates', () => {
    const urls = ['https://a.com/', 'javascript:alert(1)', 'https://esta.cbp.dhs.gov/', 'https://a.com/', 42];
    expect(classifySources(urls).map((s) => s.host)).toEqual(['esta.cbp.dhs.gov', 'a.com']);
  });
});

describe('what to check first', () => {
  it('uses the maintained entry rule for a Japanese passport', () => {
    const items = criticalItems(SAMPLE_BRIEFING, travel, true);
    expect(items.map((i) => i.id)).toEqual(['entry', 'goods', 'equipment', 'insurance']);
    expect(items[0].officialUrl).toContain('homeaffairs.gov.au');
    expect(items[1].text).toContain('プロテイン');
  });

  it('never shows the Japanese rule for another passport', () => {
    const [entry] = criticalItems(SAMPLE_BRIEFING, travel, false);
    expect(entry.officialUrl).toBeUndefined();
    expect(SAMPLE_BRIEFING.sections.visa.content).toContain(entry.text);
  });

  it('flags a line from a section without sources', () => {
    const equipment = criticalItems(SAMPLE_BRIEFING, travel, true).find((i) => i.id === 'equipment')!;
    expect(SAMPLE_BRIEFING.sections.equipment.sources).toEqual([]);
    expect(equipment.unverified).toBe(true);
  });

  it('leaves out what the plan has no text for, except the entry rule', () => {
    const { sections } = normalizeBriefing({ sections: { food: { title: '食事', content: '・米' } } });
    const items = criticalItems({ ...SAMPLE_BRIEFING, sections }, undefined, true);
    expect(items.map((i) => i.id)).toEqual(['entry', 'insurance']);
    expect(items[0]).toMatchObject({ unverified: true, basis: '情報なし' });
  });
});

describe('preparation progress', () => {
  const items = buildPrepTimeline({ sport: 'marathon', arrivalDays: 2 });
  const race = parseDay('2027-07-04');
  const at = (day: string | null, checked: string[] = []) =>
    stepProgress(items, new Set(checked), day ? parseDay(day) : null, race);
  const title = (p: ReturnType<typeof at>) => items[p.next]?.title;

  it('starts with the first step and moves on when its task is ticked', () => {
    expect(title(at('2026-12-17'))).toBe('宿を押さえる');
    const after = at('2026-12-17', ['hotel']);
    expect(after.states[0]).toBe('done');
    expect(title(after)).toBe('航空券を予約');
  });

  it('keeps an unfinished booking as the next step after its date', () => {
    const late = at('2027-05-01', ['hotel']);
    expect(late.states[1]).toBe('overdue');
    expect(title(late)).toBe('航空券を予約');
  });

  it('needs every linked task', () => {
    const step = items.findIndex((i) => i.tasks?.includes('visa'));
    expect(at('2026-12-17', ['visa']).states[step]).toBe('upcoming');
    expect(at('2026-12-17', ['visa', 'forex', 'esim']).states[step]).toBe('done');
  });

  it('a step due today is still ahead, and nothing is overdue once the race is over', () => {
    const eve = items.findIndex((i) => i.daysBefore === 1);
    expect(at('2027-07-03').states[eve]).toBe('upcoming');
    expect(at('2027-08-01').states).not.toContain('overdue');
    expect(at('2027-08-01').next).toBe(-1);
  });

  it('puts a known entry deadline first, and only while entry is possible', () => {
    const meta = { raceDate: '2027-07-04', registrationDeadline: '2027-01-08', registrationStatus: 'not_yet' } as const;
    const [first] = withEntryDeadline(items, meta);
    expect(first).toMatchObject({ tasks: ['entry'], daysBefore: 177, deadline: true });
    expect(withEntryDeadline(items, { ...meta, registrationStatus: 'closed' })).toBe(items);
    expect(withEntryDeadline(items, { ...meta, registrationDeadline: '1月上旬' })).toBe(items);
    expect(withEntryDeadline(items, { ...meta, registrationDeadline: '2027-08-01' })).toBe(items);
    expect(withEntryDeadline(items, undefined)).toBe(items);
  });

  it('has no next step before today is known, and works without a race date', () => {
    expect(at(null).next).toBe(-1);
    const undated = stepProgress(items, new Set(['hotel']), parseDay('2026-12-17'), null);
    expect(items[undated.next].title).toBe('航空券を予約');
  });
});

describe('dates', () => {
  it('accepts only real calendar days', () => {
    expect(parseDay('2027-07-04')).not.toBeNull();
    for (const bad of ['2027-02-30', '2027年7月4日', '2027-7-4', '', undefined]) expect(parseDay(bad), `${bad}`).toBeNull();
    expect(shortDate(parseDay('2027-07-04')!)).toBe('7/4(日)');
  });
});
