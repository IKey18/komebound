import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import TravelEssentials from '../../components/TravelEssentials';
import TravelRules from '../../components/TravelRules';
import { withoutTravelFacts } from '../../race-tools/no-travel';
import { conditionsKey, planDataVersion } from '../cache';
import { COUNTRIES } from '../countries';
import { buildBriefingPrompt } from '../prompts';
import { ACTIVE_RACES, RACES } from '../races';
import { raceTravel } from '../travel';
import { advisoryView, entryView, indexEntryView, travelRecordOn } from '../travel-facts';
import { AdvisoryRecord, findTravelRecord, travelContext, TravelInput, TravelRecord } from './context';
import { TRAVEL_RECHECK_DAYS, shiftDay } from './facts';
import { travelRecordPrompt } from './prompt';
import type { Destination, Rule } from './schema';

const TODAY = '2026-12-23';
const find = async (country: string, passport = '日本', departureCountry = '日本', raceId?: string, today = TODAY) =>
  (await findTravelRecord({ country, raceId }, { passport, departureCountry }, today))!;
const visa = (record: TravelRecord) => record.entry.filter((i) => i.topic === 'visa');

const rule = (change: Partial<Rule> = {}): Rule => ({
  id: 'visa', topic: 'visa', short: 'ビザ不要', text: 'ビザは要らない。', for: { passports: ['日本'] },
  status: 'confirmed', source: 'https://www.example.go.jp/', checkedOn: '2026-12-20', ...change,
});
const place = (rules: Rule[], change: Partial<Destination> = {}): Destination => ({
  id: 'xx', country: 'Testland', nameJa: 'テスト国', timeZone: 'UTC', basics: {}, rules, ...change,
});
const context = (rules: Rule[], change: Partial<TravelInput> = {}, today = TODAY) =>
  travelContext(
    { destination: place(rules), areas: {} as TravelInput['areas'], security: {}, hubs: [], departure: 'jp', departureName: '日本', passport: '日本', ...change },
    today,
  );

describe('for whom a rule is', () => {
  it('gives the same destination other rules for another passport', async () => {
    const [japanese, american] = [await find('Thailand'), await find('Thailand', 'アメリカ')];
    expect(visa(japanese)[0]).toMatchObject({ trust: 'confirmed', short: expect.stringContaining('30日') });
    expect(visa(american)).toEqual([expect.objectContaining({ trust: 'unknown', text: '' })]);
    // What everyone has to do is in both.
    for (const record of [japanese, american]) expect(record.entry.some((i) => i.topic === 'arrivalCard')).toBe(true);
  });

  it('never puts a rule for Japanese passports into anything made for another one', async () => {
    for (const country of Object.keys(COUNTRIES)) {
      const japanese = await find(country);
      const other = await find(country, 'その他');
      const everyone = new Set([...other.entry, ...other.customs].map((i) => i.key));
      const only = [...japanese.entry, ...japanese.customs].filter((i) => !everyone.has(i.key) && i.text);
      const text = travelRecordPrompt(other) + renderToStaticMarkup(createElement(TravelRules, { record: other, today: TODAY }));
      for (const item of only) expect(text, `${country} ${item.key}`).not.toContain(item.text);
      if (country !== 'Japan') expect(visa(other)[0]?.trust, country).toBe('unknown');
    }
  });

  it('does not ask EU citizens to register at the Schengen border', async () => {
    expect((await find('Spain', 'アメリカ')).entry.map((i) => i.topic)).toContain('biometrics');
    expect((await find('Spain', 'ドイツ')).entry.map((i) => i.topic)).not.toContain('biometrics');
  });

  it('lists no entry rules for the traveller’s own country', async () => {
    expect(await find('Germany', 'ドイツ')).toMatchObject({ ownCountry: true, entry: [] });
    expect(travelRecordPrompt(await find('Germany', 'ドイツ'))).toContain('自分の国の旅券で入る国');
  });

  it('keeps a territory apart from its mainland', async () => {
    const [france, polynesia, reunion] = [await find('France'), await find('French Polynesia'), await find('Réunion')];
    expect(france.entry.map((i) => i.key)).toContain('ees');
    expect(polynesia.entry.map((i) => i.key)).not.toContain('ees');
    expect(visa(polynesia)[0].text).not.toBe(visa(france)[0].text);
    expect(visa(reunion)[0].trust).toBe('unknown');
    expect(reunion.customs).toEqual([]);
  });
});

describe('when a rule holds', () => {
  const before = rule({ id: 'old', short: '60日以内', until: '2027-02-28' });
  const after = rule({ id: 'new', short: '30日以内', from: '2027-03-01' });

  it('uses the rule of the day of the trip when the rule changes in between', () => {
    const record = context([before, after]);
    const trust = (day?: string) => Object.fromEntries(travelRecordOn(record, TODAY, day).entry.map((i) => [i.key, i.trust]));
    expect(trust('2027-02-01')).toEqual({ old: 'confirmed', new: 'verify' });
    expect(trust('2027-04-01')).toEqual({ old: 'verify', new: 'confirmed' });
  });

  it('says why, for a rule that has not started or will be over', () => {
    const record = context([before, after]);
    expect(travelRecordOn(record, TODAY, '2027-02-01').entry[1].reason).toContain('まだ始まっていない');
    expect(travelRecordOn(record, TODAY, '2027-04-01').entry[0].reason).toContain('期限（2027年2月28日）が過ぎている');
  });

  it('leaves a rule that starts after the trip out of the summary', () => {
    expect(entryView(travelRecordOn(context([before, after]), TODAY, '2027-02-01'))!.text).toBe('60日以内。');
  });

  it('drops a rule that is over', () => {
    expect(context([rule({ until: '2026-12-22' })]).entry[0].trust).toBe('unknown');
  });

  it('asks to check again once the check is too old, also in a plan saved before', () => {
    const last = shiftDay('2026-12-20', TRAVEL_RECHECK_DAYS.entry);
    const saved = context([rule()]);
    expect(travelRecordOn(saved, last).entry[0].trust).toBe('confirmed');
    expect(travelRecordOn(saved, shiftDay(last, 1)).entry[0]).toMatchObject({ trust: 'verify', reason: '確認から日が経っている' });
    expect(entryView(travelRecordOn(saved, shiftDay(last, 1)))).toMatchObject({ unverified: true });
    expect(context([rule()], {}, shiftDay(last, 1)).entry[0].trust).toBe('verify');
  });

  it('does not take a page nobody has updated for years as confirmed', () => {
    expect(context([rule({ pageUpdatedOn: '2024-01-04' })]).entry[0]).toMatchObject({ trust: 'verify', reason: '参照したページの更新が古い' });
  });

  it('shows hearsay as such', () => {
    expect(context([rule({ status: 'reported' })]).entry[0].trust).toBe('verify');
  });
});

describe('customs, airport checks and transit', () => {
  it('keeps what may enter the country apart from what may go on board', async () => {
    const record = await find('Australia');
    expect(record.customs.map((i) => i.topic)).toEqual(expect.arrayContaining(['food', 'equipment']));
    expect(record.security.flatMap((s) => s.items).some((i) => ['food', 'medicine', 'equipment'].includes(i.topic))).toBe(false);
    const html = renderToStaticMarkup(createElement(TravelRules, { record, today: TODAY }));
    expect(html).toContain('機内に持ち込めるかどうかとは別です');
  });

  it('takes the airport check from the country the flight leaves', async () => {
    const record = await find('USA');
    const [out, back] = record.security;
    expect([out.leg, out.from, back.leg, back.from]).toEqual(['outbound', '日本', 'return', 'アメリカ']);
    expect(out.items.map((i) => i.topic)).not.toContain('powder');
    expect(back.items.map((i) => i.topic)).toContain('powder');
    const home = await find('Australia');
    expect(home.security[1]).toEqual({ leg: 'return', from: 'オーストラリア', items: [] });
    expect(renderToStaticMarkup(createElement(TravelRules, { record: home, today: TODAY }))).toContain('帰りの空港で止められることがあります');
  });

  it('names the countries where changing planes needs something, except where the trip goes', async () => {
    expect((await find('Mexico')).transit.map((t) => t.via)).toContain('アメリカ');
    expect((await find('USA')).transit.map((t) => t.via)).not.toContain('アメリカ');
    // Nobody has recorded the transit rule for a Chinese passport, so it is not guessed.
    expect((await find('Mexico', '中国')).transit.map((t) => t.via)).not.toContain('アメリカ');
  });
});

describe('danger information', () => {
  const advisory: AdvisoryRecord = {
    issuer: '外務省', source: 'https://www.anzen.mofa.go.jp/', checkedOn: '2026-12-20', validThrough: '2027-01-19',
    areas: [{ level: 3, area: '国境地帯' }, { level: 1, area: 'そのほか' }],
  };

  it('does not put the highest level of the country on every race', () => {
    const view = advisoryView({ ...advisory, place: { level: 1, area: 'そのほか', basis: 'rest' } }, TODAY);
    expect(view.title).toContain('レベル1');
    expect(view.caution).toBe(false);
  });

  it('says so when it is not known which area the town is in', () => {
    const unclear = { level: 3 as const, area: '国境地帯', basis: 'unclear' as const };
    for (const p of [undefined, unclear]) {
      const view = advisoryView({ ...advisory, ...(p && { place: p }) }, TODAY);
      expect(view).toMatchObject({ title: '開催地のレベルは確認できていません', caution: true });
      expect(view.text).toContain('レベル3：国境地帯');
    }
  });

  it('does not call a place safe, and warns once the check is old', () => {
    const none = { ...advisory, areas: [], place: { level: 0 as const, area: '全域', basis: 'rest' as const } };
    expect(advisoryView(none, TODAY)).toMatchObject({ caution: false, text: expect.stringContaining('「安全」という意味ではありません') });
    expect(advisoryView(none, '2027-02-01').caution).toBe(true);
  });

  it('has a level or an open question for every race the ministry covers', async () => {
    for (const race of ACTIVE_RACES) {
      const record = await find(race.country, '日本', '日本', race.slug);
      if (record.advisory) expect(record.advisory.place, race.slug).toBeDefined();
    }
  });
});

describe('what reaches the plan', () => {
  const input = { raceName: 'R', departureCountry: '日本', departureCity: '東京', passportCountry: '日本', sport: 'marathon' as const };

  it('gives the model the rules with their state, and nothing without a record', async () => {
    const prompt = buildBriefingPrompt(input, new Date('2026-12-23T00:00:00Z'), undefined, await find('Thailand'));
    expect(prompt).toContain('ビザ【確認済み・2026-12-23確認】');
    expect(prompt).toContain('税関・検疫（国に持ち込むとき）');
    expect(buildBriefingPrompt(input, new Date('2026-12-23T00:00:00Z'))).not.toContain('KomeBoundの渡航情報');
  });

  it('keeps daily needs for the page, and has a food rule for the places most races are close to', async () => {
    for (const country of ['Hong Kong', 'Singapore', 'Malaysia', 'Vietnam', 'Indonesia']) {
      const record = (await find(country))!;
      expect(record.customs.some((i) => i.topic === 'food'), country).toBe(true);
      const transport = record.practical?.find((i) => i.key === 'transport');
      expect(transport, country).toBeDefined();
      expect(buildBriefingPrompt(input, new Date('2026-12-23T00:00:00Z'), undefined, record)).not.toContain(transport!.text);
    }
  });

  it('stores a plan under other conditions once a rule changes, and leaves the saved one alone', () => {
    const [old, changed] = [context([rule()]), context([rule({ short: 'ビザが必要' })])];
    expect(conditionsKey(input, planDataVersion(undefined, old))).not.toBe(conditionsKey(input, planDataVersion(undefined, changed)));
    expect(planDataVersion(undefined, old)).toBe(planDataVersion(undefined, context([rule()])));
    expect(planDataVersion(undefined, undefined)).toBeUndefined();
  });

  it('still has an entry rule for a plan saved before the facts were stored', () => {
    const view = indexEntryView(COUNTRIES.Thailand.entry!, TODAY);
    expect(view).toMatchObject({ unverified: false, link: { label: '公的機関のサイトで確認' } });
    expect(indexEntryView(COUNTRIES.Thailand.entry!, '2027-06-01').unverified).toBe(true);
    expect(indexEntryView(COUNTRIES.Greenland.entry!, TODAY)).toMatchObject({ unverified: true, link: { label: '出典を見る' } });
  });

  it('shows a race in a country nobody has a file for', () =>
    withoutTravelFacts('Malta', () => {
      const travel = raceTravel(RACES.find((r) => r.slug === 'malta-marathon')!, new Date('2027-02-21T00:00:00Z'));
      const html = renderToStaticMarkup(createElement(TravelEssentials, { travel, whenLabel: '2月' }));
      expect(html).toContain('この国の渡航情報は、まだ確認していません');
    }));

  it('marks values without a source', () => {
    const travel = raceTravel(RACES.find((r) => r.slug === 'buriram-marathon')!, new Date('2027-01-24T00:00:00Z'));
    expect(renderToStaticMarkup(createElement(TravelEssentials, { travel, whenLabel: '1月' }))).toContain('電源（出典未確認）');
  });
});
