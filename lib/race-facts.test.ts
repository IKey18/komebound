import { describe, expect, it } from 'vitest';
import { syntheticRace } from '../race-tools/synthetic';
import { ContextItem, findRaceContext, RaceContext, raceContext } from './race-data/context';
import { itemOn, raceDetails, recordItem, recordPages, resolveRace, splitConditions, startConditions } from './race-facts';
import { Briefing, RaceMeta, SECTION_KEYS } from './types';

const NOW = new Date('2026-12-21T03:00:00Z');
const TODAY = '2026-12-21';

async function record(name: string): Promise<RaceContext> {
  const race = await findRaceContext(name, NOW);
  if (!race) throw new Error(`${name} is not in the directory`);
  return race;
}

/** A plan whose text says nothing about the race: the worst the model can hand back. */
function plan(raceName: string, raceRecord?: RaceContext, raceMeta: RaceMeta = { registrationStatus: 'unknown' }): Briefing {
  const sections = Object.fromEntries(
    SECTION_KEYS.map((key) => [key, { title: key, content: '・一般的な内容だけ', sources: [] }]),
  ) as unknown as Briefing['sections'];
  return { raceName, generatedAt: NOW.toISOString(), raceMeta, sections, raceRecord };
}

const conditionText = (briefing: Briefing, today = TODAY) =>
  startConditions(briefing.raceRecord, today).map((item) => `${item.label}【${item.trust}】${item.text}`);

describe('conditions for starting come from the record, whatever the text says', () => {
  it('Kona: qualification', async () => {
    const lines = conditionText(plan('IRONMAN World Championship', await record('IRONMAN World Championship')));
    expect(lines).toContain('出場資格【confirmed】IRONMANの各大会で出場枠を獲得した選手だけが出場できる');
    // Not checked is said as such, never as "not needed".
    expect(lines).toContain('競技ライセンス【unknown】');
    expect(lines).toContain('健康診断書【unknown】');
  });

  it('UTMB: Running Stones and the Index, documents and mandatory kit, in the order they are checked', async () => {
    const conditions = startConditions((await record('UTMB Mont-Blanc')), TODAY);
    expect(conditions.map((c) => c.key)).toEqual(['qualification', 'medical', 'documents', 'kit']);
    expect(conditions[0]).toMatchObject({ trust: 'confirmed', checkedOn: '2026-12-18' });
    expect(conditions[0].text).toMatch(/Running Stone.*UTMB Index/);
    expect(conditions[0].source).toBe('https://montblanc.utmb.world/races-runners/registrationconditions');
    expect(conditions.find((c) => c.key === 'kit')?.text).toContain('必携装備');
  });

  it('Italy: the licence', async () => {
    const licence = startConditions(await record('IRONMAN Italy Emilia-Romagna'), TODAY).find((c) => c.key === 'licence');
    expect(licence).toMatchObject({ trust: 'confirmed' });
    expect(licence?.text).toContain('FITRI');
  });

  it('a race whose qualification nobody has checked says "not checked"', async () => {
    const singapore = startConditions(await record('Singapore International Marathon'), TODAY);
    expect(singapore.find((c) => c.key === 'qualification')).toEqual({
      key: 'qualification',
      label: '出場資格',
      trust: 'unknown',
      text: '',
    });
  });

  it('an ended race has no conditions and keeps what the plan said', async () => {
    const arizona = plan('IRONMAN Arizona', await record('IRONMAN Arizona'), { registrationStatus: 'completed' });
    expect(startConditions(arizona.raceRecord, TODAY)).toEqual([]);
    expect(resolveRace(arizona, TODAY)).toEqual({ meta: arizona.raceMeta, date: 'search', entryFromRecord: false, issues: [] });
  });

  it('a race that is not listed, or a plan made before plans kept the record, is shown as before', () => {
    const unlisted = plan('IRONMAN Kathmandu Nepal', undefined, { registrationStatus: 'unknown', raceDate: '2027-04-01' });
    expect(startConditions(unlisted.raceRecord, TODAY)).toEqual([]);
    const resolved = resolveRace(unlisted, TODAY);
    expect(resolved.meta).toBe(unlisted.raceMeta);
    expect(resolved).toMatchObject({ date: 'search', issues: [] });
  });
});

describe('the date and the entry', () => {
  it('the record fills in what the search left out', async () => {
    const resolved = resolveRace(plan('IRONMAN Malaysia', await record('IRONMAN Malaysia')), TODAY);
    expect(resolved.meta).toMatchObject({
      raceDate: '2027-11-20',
      raceDateSource: 'https://www.ironman.com/races/im-malaysia',
      registrationStatus: 'open',
    });
    expect(resolved).toMatchObject({ date: 'record', entryFromRecord: true, issues: [] });
  });

  it('a day inside the race week is the same race', async () => {
    const utmb = await record('UTMB Mont-Blanc');
    const resolved = resolveRace(plan('UTMB Mont-Blanc', utmb, { registrationStatus: 'not_yet', raceDate: '2027-08-25' }), TODAY);
    expect(resolved.meta).toMatchObject({ raceDate: '2027-08-25', registrationStatus: 'not_yet', registrationDeadline: '2027-01-28' });
    expect(resolved).toMatchObject({ date: 'record', issues: [] });
  });

  it('when the official site may have changed, the record is not overwritten and the reader is told', async () => {
    // As if the search had come back with the day the race was first announced for.
    const malaysia = plan('IRONMAN Malaysia', await record('IRONMAN Malaysia'), {
      raceDate: '2027-11-21',
      registrationStatus: 'closed',
    });
    const resolved = resolveRace(malaysia, TODAY);
    expect(resolved.meta).toMatchObject({ raceDate: '2027-11-20', registrationStatus: 'open' });
    expect(resolved.date).toBe('conflict');
    expect(resolved.issues.map((i) => i.kind)).toEqual(['date', 'entry']);
    expect(resolved.issues[0].text).toBe(
      '公式サイトで確認した開催日は2027年11月20日(土)（2026年12月18日時点）、プランを作ったときの検索では2027年11月21日(日)でした。日程の逆算には確認済みの日付を使っています。最新の日程を公式サイトで確認してください。',
    );
    expect(resolved.issues[1].text).toContain('「受付中」（2026年12月18日時点）、プランを作ったときの検索では「受付終了」');
  });

  it('an unannounced date: nothing is made up, and a day the search found is flagged, not taken as confirmed', async () => {
    const singapore = await record('Singapore International Marathon');
    expect(resolveRace(plan('Singapore International Marathon', singapore), TODAY)).toMatchObject({ date: 'search', issues: [] });

    const found = plan('Singapore International Marathon', singapore, { registrationStatus: 'unknown', raceDate: '2027-12-05' });
    const resolved = resolveRace(found, TODAY);
    expect(resolved.meta?.raceDate).toBe('2027-12-05');
    expect(resolved.date).toBe('search');
    expect(resolved.issues).toEqual([
      expect.objectContaining({ kind: 'date', title: '開催日が新しく見つかっています' }),
    ]);
  });

  it('an entry status of "by qualification only" is not turned into open or closed', async () => {
    const kona = plan('IRONMAN World Championship', await record('IRONMAN World Championship'), {
      registrationStatus: 'unknown',
    });
    const resolved = resolveRace(kona, TODAY);
    expect(resolved.meta?.registrationStatus).toBe('unknown');
    expect(resolved.entryFromRecord).toBe(false);
    expect(resolved.entry?.text).toBe('参加方法：資格制');
  });
});

describe('age, worked out again on the day the plan is opened', () => {
  it('a confirmed fact past its re-check day is no longer shown as confirmed', async () => {
    const malaysia = plan('IRONMAN Malaysia', await record('IRONMAN Malaysia'), { registrationStatus: 'closed' });
    // Entry is read again after 30 days, dates after 90.
    expect(recordItem(malaysia.raceRecord, 'registration', '2027-01-17')?.trust).toBe('confirmed');
    expect(recordItem(malaysia.raceRecord, 'registration', '2027-01-18')).toMatchObject({
      trust: 'verify',
      reason: '確認から日が経っている',
    });
    const later = resolveRace(malaysia, '2027-02-01');
    expect(later.entryFromRecord).toBe(false);
    expect(later.meta).toMatchObject({ registrationStatus: 'closed', raceDate: '2027-11-20' });
    expect(resolveRace(malaysia, '2027-04-01').date).toBe('search');
  });

  it('an entry state that its own dates overtake turns on that day', () => {
    const race = syntheticRace(1);
    const entry = { state: 'not_yet' as const, methods: ['lottery' as const], opensOn: '2027-01-10' };
    const record = raceContext(
      { ...race, editions: [{ ...race.editions[0], registration: { status: 'confirmed', value: entry, source: race.website, checkedOn: '2026-12-18' } }] },
      TODAY,
    );
    expect(recordItem(record, 'registration', '2027-01-09')?.trust).toBe('confirmed');
    expect(recordItem(record, 'registration', '2027-01-10')).toMatchObject({ trust: 'verify', reason: '受付の日付を過ぎている' });
  });

  it('leaves alone what was never confirmed', () => {
    const item = { key: 'medical', label: '健康診断書', trust: 'unknown' as const, text: '' };
    expect(itemOn(item, '2030-01-01')).toBe(item);
  });
});

describe('sources that disagree', () => {
  it('both sides are kept, and neither is shown as the answer', () => {
    const race = syntheticRace(1);
    const seen = { source: race.website, checkedOn: '2026-12-18' };
    const claims = [
      { value: [{ text: '診断書が必要' }], ...seen },
      { value: [{ text: '診断書は不要' }], ...seen, source: `${race.website}faq` },
    ];
    const record = raceContext(
      { ...race, editions: [{ ...race.editions[0], facts: { medical: { status: 'conflict', claims } } }] },
      TODAY,
    );
    const medical = startConditions(record, TODAY).find((c) => c.key === 'medical');
    expect(medical).toMatchObject({ trust: 'conflict', text: '' });
    expect(medical?.claims?.map((c) => c.text)).toEqual(['診断書が必要', '診断書は不要']);
  });
});

describe('pages', () => {
  it('the entry page and the athlete guide, when the record has them', async () => {
    expect(recordPages(await record('UTMB Mont-Blanc'))).toEqual([
      { label: 'エントリーページ', url: 'https://montblanc.utmb.world/races-runners/registrationconditions' },
    ]);
    expect(recordPages(await record('IRONMAN Arizona'))).toEqual([]);
  });
});

describe('what the race page and the condition list show', () => {
  const row = (key: string, trust: ContextItem['trust'], extra: Partial<ContextItem> = {}): ContextItem => ({ key, label: key, trust, text: '', ...extra });

  it('gives a row to what is known or likely, and only names the rest', () => {
    const items = [row('qualification', 'confirmed'), row('medical', 'unknown', { likely: true }), row('documents', 'unknown'), row('kit', 'none')];
    const { shown, unchecked } = splitConditions(items);
    expect(shown.map((i) => i.key)).toEqual(['qualification', 'medical', 'kit']);
    expect(unchecked.map((i) => i.key)).toEqual(['documents']);
  });

  it('expects a health certificate in France and Italy, and a place to be earned where entry is by qualification', () => {
    const at = (country: string, methods: ('general' | 'qualification')[]) => {
      const race = syntheticRace(1);
      race.place = { ...race.place, country };
      race.editions = [{ year: 2027, registration: { status: 'confirmed', source: race.website, checkedOn: TODAY, value: { state: 'open', methods } } }];
      return raceContext(race, TODAY).items.filter((i) => i.likely).map((i) => i.key);
    };
    expect(at('Italy', ['general'])).toEqual(['medical']);
    expect(at('Germany', ['qualification'])).toEqual(['qualification']);
    expect(at('Germany', ['general'])).toEqual([]);
  });

  it('lists the details in order, with readable days, and leaves out unknown background', () => {
    const record = { items: [row('course', 'unknown'), row('fee', 'confirmed', { text: '100 EUR' }), row('dates', 'confirmed', { text: '2027-05-09' }), row('registration', 'unknown')] } as RaceContext;
    const details = raceDetails(record);
    expect(details.map((g) => g.id)).toEqual(['basics']);
    expect(details[0].items.map((i) => i.key)).toEqual(['dates', 'registration', 'fee']);
    expect(details[0].items[0].text).toContain('2027年5月9日');
  });
});
