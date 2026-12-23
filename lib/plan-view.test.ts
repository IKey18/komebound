import { describe, expect, it } from 'vitest';
import {
  classifySources,
  contentLines,
  criticalItems,
  isMissing,
  stepProgress,
  unverifiedCount,
  withDeparture,
  withEntryDeadline,
} from './plan-view';
import { parseDay } from './day';
import { normalizeBriefing } from './briefing-parse';
import { buildPrepTimeline } from './prep-timeline';
import goldCoastPlan from '../e2e/fixtures/gold-coast.json';
import { COUNTRIES, MOFA_URL } from './countries';
import { RACES } from './races';
import { indexEntryView } from './travel-facts';
import { Briefing, Sport } from './types';
import { raceTravel } from './travel';

const SAMPLE_BRIEFING = goldCoastPlan as Briefing;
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

  it('counts every entry link as a public body, unless the rule is marked as doubtful', () => {
    for (const [country, { entry }] of Object.entries(COUNTRIES)) {
      if (entry && !entry.doubtful) expect(kind(entry.url), `${country} ${entry.url}`).toBe('government');
    }
  });

  it('puts official sources first, drops unsafe ones and duplicates', () => {
    const urls = ['https://a.com/', 'javascript:alert(1)', 'https://esta.cbp.dhs.gov/', 'https://a.com/', 42];
    expect(classifySources(urls).map((s) => s.host)).toEqual(['esta.cbp.dhs.gov', 'a.com']);
  });
});

describe('what to check first', () => {
  it('uses the maintained entry rule for a Japanese passport', () => {
    const entry = indexEntryView(COUNTRIES.Australia.entry!, '2026-12-23');
    const items = criticalItems(SAMPLE_BRIEFING, travel, true, 'marathon', { entry });
    expect(items.map((i) => i.id)).toEqual(['entry', 'goods', 'equipment', 'insurance']);
    expect(items[0].links![0].url).toContain('homeaffairs.gov.au');
    expect(items[1].text).toContain('プロテイン');
  });

  it('never shows the Japanese rule for another passport', () => {
    const [entry] = criticalItems(SAMPLE_BRIEFING, travel, false, 'marathon');
    expect(entry.links).toBeUndefined();
    expect(SAMPLE_BRIEFING.sections.visa.content).toContain(entry.text);
  });

  it('flags a line from a section without sources', () => {
    const equipment = criticalItems(SAMPLE_BRIEFING, travel, true, 'marathon').find((i) => i.id === 'equipment')!;
    expect(SAMPLE_BRIEFING.sections.equipment.sources).toEqual([]);
    expect(equipment.unverified).toBe(true);
  });

  it('leaves out what the plan has no text for, except the entry rule', () => {
    const { sections } = normalizeBriefing({ sections: { food: { title: '食事', content: '・米' } } });
    const items = criticalItems({ ...SAMPLE_BRIEFING, sections }, undefined, true, 'marathon');
    expect(items.map((i) => i.id)).toEqual(['entry', 'insurance']);
    expect(items[0]).toMatchObject({ unverified: true, basis: '情報なし' });
  });

  it('sends the reader to the foreign ministry for a country without travel facts', () => {
    const malta = RACES.find((r) => r.country === 'Malta')!;
    const [entry] = criticalItems(SAMPLE_BRIEFING, raceTravel(malta, parseDay('2027-02-21')!), true, 'marathon');
    expect(entry.links![0].url).toBe(MOFA_URL);
  });
});

describe('CO2 cartridges', () => {
  const co2 = (slug?: string, sport: Sport = 'triathlon') => {
    const race = RACES.find((r) => r.slug === slug);
    const facts = race && raceTravel(race, new Date('2027-07-04T12:00:00Z'));
    return criticalItems(SAMPLE_BRIEFING, facts, true, sport).find((i) => i.id === 'co2');
  };

  it('are checked first by everyone with a bike, and by nobody else', () => {
    expect(co2('ironman-vietnam')).toBeDefined();
    expect(co2('berlin-marathon', 'marathon')).toBeUndefined();
  });

  it('cannot be flown to or from the US', () => {
    const item = co2('ironman-texas')!;
    expect(item.text).toContain('機内持ち込みも預け入れもできません');
    expect(item.text).toContain('帰りの便');
    expect(item.links!.map((l) => l.url).join()).toContain('tsa.gov');
  });

  it('elsewhere need the airline’s approval on every flight, with an alternative', () => {
    for (const slug of ['ironman-vietnam', undefined]) {
      const { text } = co2(slug)!;
      for (const part of ['航空会社の承認', '往路・復路・乗り継ぎ', '米国', '現地で買う', '携帯ポンプ']) {
        expect(text).toContain(part);
      }
    }
  });

  it('are never shown as settled in the generated text', () => {
    const lines = contentLines('・CO2カートリッジは受託荷物に入れればOK\n・炭酸ガスは4個まで可\n・CO₂は可\n・チューブは2本');
    expect(lines.map((l) => l.unverified)).toEqual([true, true, true, false]);
  });
});

describe('preparation progress', () => {
  const items = buildPrepTimeline({ kind: 'road', arrivalDays: 2 });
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

  it('puts the departure date the traveller typed into the plan', () => {
    const day = (value: string) => withDeparture(items, parseDay(value), race);
    expect(day('2027-07-01').find((i) => i.fixed)).toMatchObject({ title: '出発予定日', daysBefore: 3 });
    const order = day('2027-07-01').map((i) => i.daysBefore);
    expect(order).toEqual([...order].sort((a, b) => b - a));
    expect(day('2027-07-05')).toBe(items);
    expect(withDeparture(items, null, race)).toBe(items);
    expect(withDeparture(items, parseDay('2027-07-01'), null)).toBe(items);
  });

  it('has no next step before today is known, and works without a race date', () => {
    expect(at(null).next).toBe(-1);
    const undated = stepProgress(items, new Set(['hotel']), parseDay('2026-12-17'), null);
    expect(items[undated.next].title).toBe('航空券を予約');
  });
});
