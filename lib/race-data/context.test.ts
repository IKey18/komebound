import { describe, expect, it } from 'vitest';
import { CASES } from '../../eval/cases';
import { syntheticRace } from '../../race-tools/synthetic';
import { ContextItem, findRaceContext, RaceContext, raceContext } from './context';
import { editionState, isStale, nextEdition, planStatus, sourceKind } from './facts';
import type { Edition, RaceRecord } from './schema';

const NOW = new Date('2026-12-21T03:00:00Z');
const context = async (name: string, now = NOW) => (await findRaceContext(name, now))!;
const item = (c: RaceContext, key: string) => c.items.find((i) => i.key === key) as ContextItem;

describe('the races of the quality benchmark', () => {
  it('Malaysia: the date that was moved, open entries, and what nobody has checked', async () => {
    const c = await context('IRONMAN Malaysia 2027');
    expect(c).toMatchObject({ id: 'ironman-malaysia', series: ['IRONMAN'], edition: { year: 2027, state: 'scheduled' } });
    expect(item(c, 'dates')).toMatchObject({
      trust: 'confirmed',
      source: 'https://www.ironman.com/races/im-malaysia',
      checkedOn: '2026-12-18',
    });
    expect(item(c, 'dates').text).toContain('2027-11-20');
    expect(item(c, 'registration').text).toContain('受付中');
    expect(item(c, 'licence')).toEqual({ key: 'licence', label: '競技ライセンス', trust: 'unknown', text: '' });
  });

  it('Kona: by qualification', async () => {
    const c = await context('アイアンマン世界選手権');
    expect(item(c, 'registration').text).toContain('資格制');
    expect(item(c, 'qualification').trust).toBe('confirmed');
  });

  it('Italy: sold out, and a licence is needed. France: no medical certificate', async () => {
    const italy = await context('IRONMAN Italy Emilia-Romagna');
    expect(item(italy, 'registration').text).toContain('売り切れ');
    expect(item(italy, 'licence').text).toMatch(/年間ライセンス.*1日ライセンス/);
    expect(item(await context('IRONMAN France'), 'medical').trust).toBe('none');
  });

  it('Berlin: also under its old name', async () => {
    const c = await context('BMW Berlin Marathon 2027');
    expect(c).toMatchObject({ id: 'berlin-marathon', otherNames: ['BMW Berlin Marathon'] });
    expect(item(c, 'registration').text).toMatch(/締切.*抽選/);
  });

  it('UTMB: one race within a week, and entries that open later', async () => {
    const c = await context('UTMB Mont-Blanc');
    expect(item(c, 'dates').text).toBe('2027-08-22〜2027-08-28（UTMBは2027-08-25）');
    expect(item(c, 'registration')).toMatchObject({ trust: 'confirmed' });
    expect(item(c, 'registration').text).toContain('受付開始：2027-01-19');
    expect(item(c, 'kit').trust).toBe('confirmed');
    // Once the opening day has come, "not open yet" is no longer passed on as a fact.
    const later = await context('UTMB Mont-Blanc', new Date('2027-01-19T03:00:00Z'));
    expect(item(later, 'registration').trust).toBe('verify');
  });

  it('HYROX: divisions are not distances', async () => {
    const c = await context('HYROX Singapore');
    expect(c.events).toHaveLength(1);
    expect(c.events[0]).toMatchObject({ format: 'HYROX', divisions: ['Open', 'Pro', 'Doubles', 'Doubles Pro', 'Relay'] });
    expect(item(c, 'place').text).toContain('Singapore National Stadium');
  });

  it('Singapore: not announced is not the same as not checked', async () => {
    const c = await context('Singapore International Marathon');
    expect(c.edition!.state).toBe('unannounced');
    expect(item(c, 'dates').trust).toBe('none');
    expect(item(c, 'registration').trust).toBe('unknown');
  });

  it('Arizona: ended, with nothing to plan for', async () => {
    const c = await context('IRONMAN Arizona');
    expect(c.ended!.note).toContain('2025');
    expect(c.edition).toBeUndefined();
    expect(c.items).toEqual([]);
  });

  it('a race of five distances has one entry', async () => {
    const c = await context('Lavaredo Ultra Trail');
    expect(c.events.map((e) => e.distanceKm)).toEqual([120, 80, 50, 20, 10]);
    expect(item(c, 'registration').text).toBe('締切、Lavaredo 10Kは受付中');
    expect(item(c, 'medical').text).toContain('健康診断書が必須');
  });

  it('agrees with the known answers of the evaluation', async () => {
    const compared: string[] = [];
    for (const { id, input, facts } of CASES) {
      const c = await findRaceContext(input.raceName, NOW);
      const dates = c?.edition && item(c, 'dates');
      const expected = facts.raceDate?.expected as string[] | null | undefined;
      if (!dates || !expected) continue;
      expect(expected.some((day) => dates.text.includes(day)), id).toBe(true);
      compared.push(id);
    }
    expect(compared.length).toBeGreaterThanOrEqual(7);
  });

  it('is empty for a race that is not listed', async () => {
    expect(await findRaceContext('IRONMAN Kathmandu Nepal', NOW)).toBeUndefined();
    // Another event under the name of a listed race: its date and conditions are not these.
    expect(await findRaceContext('IRONMAN Vietnam 5150', NOW)).toBeUndefined();
    expect(await findRaceContext('Berlin Marathon Inline Skating', NOW)).toBeUndefined();
  });
});

describe('trust', () => {
  const SEEN = { source: 'https://synthetic-0001.example/', checkedOn: '2026-12-18' };
  const NEWS = { source: 'https://news.invalid/x', checkedOn: '2026-12-18' };
  const value = { start: '2027-06-13' };
  const of = (edition: Partial<Edition>, today = '2026-12-21') => {
    const race = syntheticRace(1);
    return raceContext({ ...race, editions: [{ ...race.editions[0], ...edition }] }, today);
  };

  it('only official pages read recently are passed on as confirmed', () => {
    const dates = (fact: Edition['dates'], today?: string) => item(of({ dates: fact }, today), 'dates');
    expect(dates({ status: 'confirmed', value, ...SEEN }).trust).toBe('confirmed');
    expect(dates({ status: 'confirmed', value, ...SEEN }, '2027-04-01')).toMatchObject({
      trust: 'verify',
      reason: '確認から日が経っている',
    });
    expect(dates({ status: 'reported', value, ...NEWS })).toMatchObject({
      trust: 'verify',
      reason: '公式ではなく第三者の情報',
    });
    expect(dates({ status: 'unverified', value })).toMatchObject({ trust: 'verify', reason: '出典の記録が無い' });
    expect(dates(undefined)).toEqual({ key: 'dates', label: '開催日', trust: 'unknown', text: '' });
  });

  it('says until when a confirmed fact holds, so a plan opened later can tell it went old', () => {
    const dates = item(of({ dates: { status: 'confirmed', value, ...SEEN } }), 'dates');
    expect(dates).toMatchObject({ validThrough: '2027-03-18', expiry: '確認から日が経っている' });
    // The day isStale turns.
    expect(isStale('2026-12-18', 'dates', '2027-03-18')).toBe(false);
    expect(isStale('2026-12-18', 'dates', '2027-03-19')).toBe(true);
    expect(item(of({}), 'place')).toMatchObject({ trust: 'confirmed', validThrough: '2027-12-18' });

    // A lottery that opens on 10 January is not "before opening" any more on that day.
    const entry = { state: 'not_yet' as const, methods: ['lottery' as const], opensOn: '2027-01-10', closesOn: '2027-01-20' };
    const c = of({ registration: { status: 'confirmed', value: entry, ...SEEN } });
    expect(item(c, 'registration')).toMatchObject({ validThrough: '2027-01-09', expiry: '受付の日付を過ぎている' });
    expect(c.values?.entry).toEqual({ status: 'not_yet', closesOn: '2027-01-20' });
    expect(item(of({ registration: { status: 'confirmed', value: entry, ...SEEN } }, '2027-01-10'), 'registration')).toMatchObject({
      trust: 'verify',
      reason: '受付の日付を過ぎている',
    });
  });

  it('gives the days as values, the first event standing for the race', () => {
    const week = { start: '2027-08-23', end: '2027-08-29', byEvent: { main: '2027-08-27' } };
    expect(of({ dates: { status: 'confirmed', value: week, ...SEEN } }).values?.dates).toEqual({
      start: '2027-08-23',
      end: '2027-08-29',
      main: '2027-08-27',
    });
    expect(of({ dates: { status: 'none', ...SEEN } }).values?.dates).toBeUndefined();
  });

  it('a conflict has both sides and no winner', () => {
    const claims = [{ value, ...SEEN }, { value: { start: '2027-06-20' }, ...SEEN, note: '別のページ' }];
    const c = of({ dates: { status: 'conflict', claims } });
    expect(item(c, 'dates')).toMatchObject({
      trust: 'conflict',
      text: '',
      claims: [{ text: '2027-06-13' }, { text: '2027-06-20', note: '別のページ' }],
    });
    expect(c.edition!.state).toBe('unknown');
  });

  it('an edition in another town says so', () => {
    expect(item(of({}), 'place').text).toBe('Hannover 1, Germany');
    const moved = of({ place: { status: 'confirmed', value: { city: 'Celle', venue: 'Schloss' }, ...SEEN } });
    expect(item(moved, 'place').text).toBe('Celle、会場：Schloss');
  });

  it('rules can be limited to some of the participants', () => {
    const note = { text: '診断書が必要', for: { events: ['main'], nationalities: ['日本'], entry: '一般' } };
    const c = of({ facts: { medical: { status: 'confirmed', value: [note], ...SEEN } } });
    expect(item(c, 'medical').text).toBe('診断書が必要（対象：フルマラソン、日本国籍、一般）');
  });

  it('moves on to the next year by itself', () => {
    const race = syntheticRace(1);
    const editions: Edition[] = [
      { year: 2026, dates: { status: 'confirmed', value: { start: '2026-06-14' }, ...SEEN } },
      { year: 2027, dates: { status: 'confirmed', value: { start: '2027-06-12', end: '2027-06-13' }, ...SEEN } },
      { year: 2028, dates: { status: 'none', ...SEEN } },
    ];
    const at = (today: string, over: Partial<RaceRecord> = {}) => nextEdition({ ...race, editions, ...over }, today)?.year;
    expect(['2026-06-14', '2026-06-15', '2027-06-13', '2027-06-14', '2029-01-01'].map((day) => at(day))).toEqual([
      2026,
      2027,
      2027,
      2028,
      undefined,
    ]);
    expect(raceContext({ ...race, editions }, '2026-12-21').previousYear).toBe(2026);

    const disruption = { kind: 'cancelled' as const, note: '台風', ...SEEN };
    const cancelled = editions.map((e) => (e.year === 2027 ? { ...e, disruption } : e));
    expect(at('2026-12-21', { editions: cancelled })).toBe(2028);
    expect(at('2026-12-21', { ended: { note: '終了', ...SEEN } })).toBeUndefined();
  });

  it('names the state of an edition', () => {
    const edition: Edition = { year: 2027, dates: { status: 'confirmed', value, ...SEEN } };
    expect(editionState(edition, '2027-06-13')).toBe('scheduled');
    expect(editionState(edition, '2027-06-14')).toBe('held');
    expect(editionState({ year: 2027 }, '2027-06-14')).toBe('unknown');
    const postponed = { kind: 'postponed' as const, note: '台風', ...SEEN };
    expect(editionState({ ...edition, disruption: postponed }, '2027-06-01')).toBe('postponed');
  });
});

describe('sources', () => {
  const race = { website: 'https://www.race.example/', officialHosts: ['entry.invalid'], series: ['ironman' as const] };
  it.each([
    ['https://race.example/x', 'official'],
    ['https://tickets.race.example/x', 'official'],
    ['https://entry.invalid/', 'official'],
    ['https://www.ironman.com/x', 'official'],
    ['https://www.mofa.go.jp/x', 'public'],
    ['https://notrace.example/', 'third-party'],
    ['https://race.example.evil.test/', 'third-party'],
  ])('%s is %s', (url, kind) => expect(sourceKind(url, race)).toBe(kind));
});

describe('in the words of the rest of the app', () => {
  it('maps the entry state to the one a plan uses', () => {
    expect(planStatus({ state: 'open' })).toBe('open');
    expect(planStatus({ state: 'not_yet' })).toBe('not_yet');
    expect(planStatus({ state: 'closed' })).toBe('closed');
    expect(planStatus({ state: 'sold_out' })).toBe('closed');
    expect(planStatus({ methods: ['qualification'] })).toBe('unknown');
    expect(planStatus(undefined)).toBe('unknown');
  });
  it('counts whole days', () => {
    expect(isStale('2026-12-18', 'registration', '2027-01-17')).toBe(false);
    expect(isStale('2026-12-18', 'registration', '2027-01-18')).toBe(true);
  });
});
