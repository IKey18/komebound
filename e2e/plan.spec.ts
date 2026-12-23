import type { Page } from '@playwright/test';
import type { RaceContext } from '../lib/race-data/context';
import type { TravelRecord } from '../lib/travel-data/context';
import type { Briefing } from '../lib/types';
import { BRIEFING, BRIEFING_ID, expect, expectNoA11yViolations, seedBriefing, test } from './helpers';

const MISSING = 'この項目の情報を取得できませんでした。公式サイト等でご確認ください。';

test.describe('plan page', () => {
  // The example race is on 2027-07-04, its entry deadline on 2027-01-08.
  test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-17T03:00:00Z')));

  test('finishing the next step ticks the checklist, moves on, and survives a reload', async ({ page }) => {
    await seedBriefing(page, BRIEFING_ID, BRIEFING);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    const next = page.getByRole('region', { name: '次にやること' });
    await expect(next).toContainText('大会にエントリー');
    await expect(next).toContainText('1/8(金)まで');

    await next.getByRole('button', { name: '完了にする' }).click();
    await expect(next).toContainText('宿を押さえる');
    await expect(page.getByRole('checkbox', { name: /大会エントリーと登録内容の確認/ })).toBeChecked();

    await page.reload();
    await expect(page.getByRole('checkbox', { name: /大会エントリーと登録内容の確認/ })).toBeChecked();
    await expect(next).toContainText('宿を押さえる');

    await page.getByRole('checkbox', { name: /大会エントリーと登録内容の確認/ }).uncheck();
    await expect(next).toContainText('大会にエントリー');
  });

  test('the contents jump to a topic without adding history', async ({ page, isMobile }) => {
    await page.goto('/sample');
    const before = await page.evaluate(() => history.length);
    if (isMobile) await page.getByRole('button', { name: '目次をすべて見る' }).click();
    const contents = isMobile ? page.getByRole('dialog', { name: '目次' }) : page.getByRole('navigation', { name: '目次' });
    await contents.getByRole('link', { name: '気候・天候' }).click();

    const heading = page.locator('#section-weather h3');
    await expect(heading).toBeInViewport();
    // Not hidden behind the header or, on phones, the tab bar.
    await expect.poll(async () => (await heading.boundingBox())!.y).toBeGreaterThan(isMobile ? 110 : 61);
    await expect(page.locator('#section-weather')).toBeFocused();
    expect(await page.evaluate(() => history.length)).toBe(before);
  });

  test('a closed topic is still in the printed page', async ({ page }) => {
    await seedBriefing(page, BRIEFING_ID, BRIEFING);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    const topic = page.locator('#section-food');
    await topic.getByRole('button').first().click();
    await expect(topic.getByText('Woolworths')).toBeHidden();
    await page.emulateMedia({ media: 'print' });
    await expect(topic.getByText('Woolworths')).toBeVisible();
    await expect(page.getByRole('button', { name: 'URLをコピー' })).toBeHidden();
  });

  test('says which information is official, unconfirmed or without a source', async ({ page }) => {
    await seedBriefing(page, BRIEFING_ID, BRIEFING);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    const critical = page.getByRole('region', { name: '優先して確認すること' });
    await expect(critical.getByRole('listitem')).toHaveCount(4);
    await expect(critical.getByRole('link', { name: /公的機関のサイトで確認/ })).toHaveAttribute('href', /homeaffairs\.gov\.au/);
    await expect(page.locator('#section-visa').getByRole('listitem').filter({ hasText: 'agriculture.gov.au' }).first()).toContainText('公的機関');
    await expect(page.locator('#section-visa').getByRole('listitem').filter({ hasText: 'australiaeta.info' })).not.toContainText('公的機関');
    await expect(page.locator('#section-equipment')).toContainText('参照元はありません');
  });

  test('a plan with gaps shows the rest and offers a retry', async ({ page }) => {
    const gaps: Briefing = {
      ...BRIEFING,
      raceMeta: { registrationStatus: 'unknown' },
      sections: {
        ...BRIEFING.sections,
        flight: { title: 'フライト・空港移動', content: MISSING, sources: [] },
        equipment: { title: '機材輸送', content: MISSING, sources: [] },
      },
    };
    await seedBriefing(page, BRIEFING_ID, gaps);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
    await expect(page.getByText('開催日は未確認')).toBeVisible();
    await expect(page.locator('#section-flight')).toContainText('集められませんでした');
    await expect(page.locator('#section-flight').getByRole('link', { name: /作り直す/ })).toHaveAttribute('href', /race=Gold/);
    // Without a race date there must be no invented dates.
    await expect(page.locator('#timeline')).not.toContainText(/\d+\/\d+\(/);
    await expectNoA11yViolations(page);
  });

  test('facts measured for Japanese travellers are hidden for everyone else', async ({ page }) => {
    await seedBriefing(page, BRIEFING_ID, {
      ...BRIEFING,
      input: { ...BRIEFING.input!, departureCountry: 'フランス', departureCity: 'パリ', passportCountry: 'フランス' },
    });
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.getByText('パリ発')).toBeVisible();
    await expect(page.locator('#travel')).toContainText('AUD');
    await expect(page.locator('#travel')).not.toContainText(/日本より|日本国籍/);
    await expect(page.getByRole('link', { name: /公的機関のサイトで確認/ })).toHaveCount(0);
  });

  const vietnam = (raceMeta: Partial<NonNullable<Briefing['raceMeta']>>, travelDate?: string): Briefing => ({
    ...BRIEFING,
    raceName: 'IRONMAN Vietnam',
    generatedAt: '2026-12-17T03:00:00Z',
    raceMeta: { registrationStatus: 'unknown', ...raceMeta },
    input: { ...BRIEFING.input!, raceName: 'IRONMAN Vietnam', sport: 'triathlon', travelDate },
  });
  const open = async (page: Page, briefing: Briefing) => {
    await seedBriefing(page, BRIEFING_ID, briefing);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
  };
  const issues = (page: Page) => page.getByRole('note', { name: '大会の情報について' });

  test('agreeing facts: booking searches for the host town, not the race name', async ({ page }) => {
    await open(page, vietnam({ raceDate: '2027-05-09', venue: 'Da Nang, Vietnam' }));
    await expect(issues(page)).toHaveCount(0);
    await expect(page.locator('a[href*="booking.com"]')).toHaveAttribute('href', /ss=Da%20Nang%2C%20Vietnam$/);
    await expect(page.locator('#travel')).toContainText('日本より2時間遅い');
  });

  test('a different host town is pointed out, and nobody is sent to book there', async ({ page }) => {
    await open(page, vietnam({ raceDate: '2027-05-09', venue: 'Phu Quoc, Vietnam' }));
    await expect(issues(page)).toContainText('開催地の情報が一致していません');
    await expect(issues(page)).toContainText('Phu Quoc');
    await expect(page.getByText('開催地は要確認')).toBeVisible();
    await expect(page.locator('a[href*="booking.com"], a[href*="google.com/search"]')).toHaveCount(0);
    await expect(page.locator('#booking')).toContainText('開催地を確認できていないため');
    // What depends on the country alone still holds.
    await expect(page.locator('#travel')).toContainText('VND');
    await expect(page.locator('#travel')).not.toContainText(/日本より|直行便換算/);
    await expectNoA11yViolations(page);
  });

  test('a date from another site is shown as one to confirm', async ({ page }) => {
    const raceDate = '2027-05-09';
    await open(page, vietnam({ raceDate, raceDateSource: 'https://races.example.com/vietnam' }));
    await expect(page.getByText('2027年5月9日(日)（公式サイトで要確認）')).toBeVisible();
  });

  test('a date from the race’s own site is shown as it is', async ({ page }) => {
    await open(page, vietnam({ raceDate: '2027-05-09', raceDateSource: 'https://www.ironman.com/races/im-vietnam' }));
    await expect(page.getByText('2027年5月9日(日)', { exact: true })).toBeVisible();
  });

  test('a past edition is never counted down to', async ({ page }) => {
    await open(page, vietnam({ raceDate: '2019-01-01' }));
    await expect(page.getByText(/次回の開催日は未確認（前回は2019年1月1日/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'カレンダーに追加' })).toHaveCount(0);
    await expect(page.locator('#timeline')).not.toContainText(/\d+\/\d+\(/);
  });

  test('CO2 cartridges are something to check, not to pack', async ({ page }) => {
    await open(page, vietnam({ raceDate: '2027-05-09', venue: 'Da Nang, Vietnam' }));
    const co2 = page.getByRole('region', { name: '優先して確認すること' }).getByRole('listitem').filter({ hasText: 'CO2カートリッジ' });
    await expect(co2).toContainText('航空会社の承認');
    await expect(co2).toContainText('携帯ポンプ');
    await expect(co2.getByRole('link', { name: /TSA/ })).toHaveAttribute('href', /^https:\/\/www\.tsa\.gov\//);
    await expect(page.getByLabel(/CO2カートリッジの可否を全便で確認/)).toBeVisible();
    await expect(page.getByText('受託荷物に入れる')).toHaveCount(0);
  });

  test('the departure date shows in the header and the timeline, and is checked against the race', async ({ page }) => {
    await open(page, vietnam({ raceDate: '2027-05-09', venue: 'Da Nang, Vietnam' }, '2027-05-04'));
    await expect(page.getByText('東京発・5/4(火)出発予定')).toBeVisible();
    await expect(page.locator('#timeline').getByRole('listitem').filter({ hasText: '出発予定日' })).toContainText('5/4(火)');
    await expect(page.getByText(/出発予定日（.*日付を確認してください/)).toHaveCount(0);
  });

  test('a departure after the race is pointed out', async ({ page }) => {
    await open(page, vietnam({ raceDate: '2027-05-09', venue: 'Da Nang, Vietnam' }, '2027-05-20'));
    await expect(page.getByText('出発予定日（5/20(木)）が、大会日（5/9(日)）より後です')).toBeVisible();
  });

  test('the official link is the race page, not the front page the search found', async ({ page }) => {
    await open(page, vietnam({ raceDate: '2027-05-09', raceWebsite: 'https://www.ironman.com/' }));
    await expect(page.getByRole('link', { name: '公式サイト' }).first()).toHaveAttribute('href', /ironman\.com\/races\/im-/);
    await expect(page.locator('a[href="https://www.ironman.com/"]')).toHaveCount(0);
  });

  test('a stored plan for an area of danger level 2 warns and links to no booking', async ({ page }) => {
    await seedBriefing(page, BRIEFING_ID, {
      ...BRIEFING,
      raceName: 'Dubai Marathon',
      raceMeta: { ...BRIEFING.raceMeta!, venue: 'Dubai, UAE' },
      input: { ...BRIEFING.input!, raceName: 'Dubai Marathon' },
    });
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.getByRole('note', { name: '危険情報' })).toContainText('不要不急の渡航は止めてください');
    await expect(page.locator('#booking')).toHaveCount(0);
    await expect(page.locator('a[href="#booking"]')).toHaveCount(0);
    await expectNoA11yViolations(page);
  });

  test('an unlisted race: a venue at danger level 2 warns, any other venue is not called checked', async ({ page }) => {
    const unlisted = (venue: string): Briefing => ({ ...vietnam({ venue }), raceName: 'Desert Night Run' });
    await open(page, unlisted('Aqaba, Jordan'));
    await expect(page.getByRole('note', { name: '危険情報' })).toContainText('ヨルダン');
    await expect(page.locator('#booking')).toHaveCount(0);
    await open(page, unlisted('Windhoek, Namibia'));
    await expect(page.locator('#overview')).toContainText('開催地の危険情報を確かめていません');
  });

  test('a plan for an ended race says so', async ({ page }) => {
    await open(page, { ...vietnam({ venue: 'Tempe, Arizona, USA' }), raceName: 'IRONMAN Arizona' });
    await expect(issues(page)).toContainText('この大会は開催を終了しています');
    await expect(page.locator('a[href*="booking.com"]')).toHaveCount(0);
  });
});

test.describe('facts from the race database', () => {
  test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-21T03:00:00Z')));

  const OFFICIAL = 'https://www.ironman.com/races/im-world-championship-kona';
  const seen = { source: OFFICIAL, checkedOn: '2026-12-18' };
  // What the directory would hand over for Kona, with one fact of every kind.
  const KONA: RaceContext = {
    id: 'ironman-world-championship-kona',
    name: 'IRONMAN World Championship',
    nameJa: 'アイアンマン世界選手権',
    otherNames: [],
    series: ['IRONMAN'],
    events: [{ name: 'IRONMAN World Championship', format: 'フルディスタンス', distanceKm: 226 }],
    place: { country: 'USA', city: 'Kona, Hawaii', cityJa: 'コナ' },
    usualMonth: 10,
    edition: { year: 2027, name: 'IRONMAN World Championship', state: 'scheduled', pages: { race: OFFICIAL } },
    items: [
      { key: 'dates', label: '開催日', trust: 'confirmed', text: '2027-10-09', ...seen, validThrough: '2027-03-18', expiry: '確認から日が経っている' },
      { key: 'registration', label: 'エントリー', trust: 'confirmed', text: '参加方法：資格制', ...seen, validThrough: '2027-01-17', expiry: '確認から日が経っている' },
      { key: 'qualification', label: '出場資格', trust: 'confirmed', text: 'IRONMANの各大会で出場枠を獲得した選手だけが出場できる', ...seen, validThrough: '2027-06-16', expiry: '確認から日が経っている' },
      { key: 'licence', label: '競技ライセンス', trust: 'unknown', text: '' },
      // Confirmed once, but its re-check day has passed by the day the plan is opened.
      { key: 'medical', label: '健康診断書', trust: 'confirmed', text: '診断書は不要', ...seen, validThrough: '2026-12-20', expiry: '確認から日が経っている' },
      {
        key: 'documents',
        label: '必要書類',
        trust: 'conflict',
        text: '',
        reason: '情報源によって内容が違う',
        claims: [
          { text: '受付で写真つき身分証', ...seen },
          { text: '受付でパスポート', source: `${OFFICIAL}/faq`, checkedOn: '2026-12-18' },
        ],
      },
    ],
    officialUrls: [OFFICIAL],
    officialHosts: ['ironman.com'],
    values: { dates: { start: '2027-10-09', end: '2027-10-09', main: '2027-10-09' }, entry: { status: 'unknown' } },
  };
  /** `null`: a plan from before plans kept the record. */
  const kona = (raceMeta: Partial<NonNullable<Briefing['raceMeta']>> = {}, raceRecord: RaceContext | null = KONA): Briefing => ({
    ...BRIEFING,
    raceName: 'IRONMAN World Championship',
    generatedAt: '2026-12-19T03:00:00Z',
    raceMeta: { registrationStatus: 'unknown', ...raceMeta },
    input: { ...BRIEFING.input!, raceName: 'IRONMAN World Championship', sport: 'triathlon', travelDate: undefined },
    raceRecord: raceRecord ?? undefined,
  });
  const open = async (page: Page, briefing: Briefing) => {
    await seedBriefing(page, BRIEFING_ID, briefing);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
  };
  const conditions = (page: Page) => page.locator('#conditions');

  test('the conditions for starting are on the page even when the text says nothing about them', async ({ page }) => {
    // The sample plan's text is about another race: no word on qualification.
    await open(page, kona());
    await expect(page.locator('[id^="section-"]').filter({ hasText: '出場枠' })).toHaveCount(0);
    const list = conditions(page);
    await expect(list.getByRole('heading', { name: '大会の参加条件' })).toBeVisible();
    await expect(list).toContainText('出場資格確認済み');
    await expect(list).toContainText('IRONMANの各大会で出場枠を獲得した選手だけが出場できる');
    await expect(list.getByRole('link', { name: '2026年12月18日に公式ページで確認' }).first()).toHaveAttribute('href', /^https:\/\/www\.ironman\.com\//);
    // Not checked is said as such, with where to look.
    await expect(list).toContainText(/まだ確認していない項目：競技ライセンス.*「不要」という意味ではありません/);
    await expect(list.getByRole('link', { name: '大会の公式サイトで参加条件を確かめる' })).toHaveAttribute('href', /^https:\/\/www\.ironman\.com\//);
    // Kept apart from the entry rules of the country.
    await expect(page.locator('#section-visa')).not.toContainText('大会の参加条件');
    await expect(page.getByRole('region', { name: '優先して確認すること' })).toContainText('公式ページで確認した内容を、確認した日と一緒に');
    await expectNoA11yViolations(page);
  });

  test('race week: this year’s facts, last year’s marked as such, and the kit on the checklist', async ({ page }) => {
    const fact = { trust: 'confirmed' as const, ...seen, validThrough: '2027-03-18' };
    await open(page, kona({}, {
      ...KONA,
      items: [
        ...KONA.items,
        { key: 'kit', label: '必携装備', text: '笛\nライト', lines: ['笛', 'ライト'], ...fact },
        { key: 'startFinish', label: 'スタートとフィニッシュ', text: '港の広場を6:30にスタート', ...fact },
        { key: 'access', label: '会場への行き方', text: '空港から車で15分', ...fact },
      ],
      reference: { year: 2026, items: [{ key: 'bags', label: '荷物預け', text: '青い袋は前日に預ける', ...fact }] },
    }));
    const week = page.locator('#race-week');
    await expect(week).toContainText('港の広場を6:30にスタート');
    await expect(week).toContainText('前回（2026年）の内容：参考');
    await expect(week).toContainText('青い袋は前日に預ける');
    await expect(page.locator('#race-stay')).toContainText('空港から車で15分');
    await expect(page.getByRole('checkbox', { name: /笛/ })).toBeVisible();
    await expect(page.getByRole('checkbox', { name: /青い袋/ })).toHaveCount(0);
    await expectNoA11yViolations(page);
  });

  test('a fact past its re-check day is not shown as confirmed, and disagreeing sources are both shown', async ({ page }) => {
    await open(page, kona());
    const medical = conditions(page).locator('dl > div').filter({ hasText: '健康診断書' });
    await expect(medical).toContainText('要再確認');
    await expect(medical).toContainText('確認から日が経っている');
    await expect(medical).not.toContainText('確認済み');
    await expect(conditions(page)).toContainText('情報が食い違い');
    await expect(conditions(page)).toContainText('受付で写真つき身分証');
    await expect(conditions(page)).toContainText('受付でパスポート');
  });

  test('the date confirmed on the official page wins over the search, and the difference is pointed out', async ({ page }) => {
    await open(page, kona({ raceDate: '2027-10-16' }));
    const note = page.getByRole('note', { name: '大会の情報について' });
    await expect(note).toContainText('開催日の情報が一致していません');
    await expect(note).toContainText('2027年10月9日(土)（2026年12月18日時点）、プランを作ったときの検索では2027年10月16日(土)');
    await expect(page.getByText('2027年10月9日(土)（公式サイトで要確認）')).toBeVisible();

    // Agreeing, the date is shown as confirmed.
    await open(page, kona({ raceDate: '2027-10-09' }));
    await expect(page.getByText('2027年10月9日(土)', { exact: true })).toBeVisible();
    await expect(page.getByText('開催状況')).toBeVisible();
    await expect(page.getByText('2027年大会：開催予定')).toBeVisible();
  });

  test('a plan made before plans kept the record shows nothing from it', async ({ page }) => {
    await open(page, kona({}, null));
    await expect(conditions(page)).toHaveCount(0);
    await expect(page.getByRole('region', { name: '優先して確認すること' })).toContainText('どれも確認済みの情報ではありません');
  });

  test('the race page lists the conditions too', async ({ page }) => {
    await page.goto('/races/ironman-world-championship-kona');
    const section = page.getByRole('region', { name: '大会の参加条件' });
    await expect(section).toContainText('出場枠を獲得した選手だけが出場できる');
    await expect(section).toContainText(/まだ確認していない項目：競技ライセンス/);
  });

  test('the race page shows the date and entry without a plan being made', async ({ page }) => {
    await page.goto('/races/ironman-70-3-da-nang');
    const details = page.getByRole('region', { name: '大会の情報（2027年）' });
    await expect(details).toContainText('2027年5月9日');
    await expect(details).toContainText('公式ではなく第三者の情報');
    await expect(details).toContainText('ダナン国際空港');
    const section = page.getByRole('region', { name: '大会の参加条件' });
    await expect(section).toContainText('身分証を求められるのが一般的');
    await expect(section.getByText('未確認', { exact: true })).toHaveCount(0);
    await expectNoA11yViolations(page);
  });
});

test.describe('travel facts stored with the plan', () => {
  test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-24T03:00:00Z')));

  const item = { source: 'https://immi.homeaffairs.gov.au/', checkedOn: '2026-12-23', trust: 'confirmed' as const, validThrough: '2027-03-23' };
  const record: TravelRecord = {
    country: 'Australia',
    nameJa: 'オーストラリア',
    passport: 'アメリカ',
    entry: [
      { ...item, key: 'visa', topic: 'visa', label: 'ビザ', short: '米国旅券の決まり', text: '米国の旅券の人の条件。' },
      { ...item, key: 'later', topic: 'documents', label: '必要書類', short: '新しい書類', text: '新しい書類が要る。', from: '2027-08-01' },
    ],
    customs: [{ ...item, key: 'food', topic: 'food', label: '食品・補給食', short: '食品は申告', text: '食品はすべて申告する。' }],
    security: [
      { leg: 'outbound', from: 'アメリカ', items: [] },
      { leg: 'return', from: 'オーストラリア', items: [] },
    ],
    transit: [],
  };

  test('are shown for that passport, on that date, and never the Japanese rule', async ({ page }) => {
    await seedBriefing(page, BRIEFING_ID, {
      ...BRIEFING,
      input: { ...BRIEFING.input!, passportCountry: 'アメリカ', departureCountry: 'アメリカ', travelDate: '2027-06-30' },
      travelRecord: record,
    });
    await page.goto(`/briefing/${BRIEFING_ID}`);
    const rules = page.locator('#rules');
    await expect(rules).toContainText('入国の条件（アメリカの普通旅券）');
    await expect(rules).toContainText('2027年8月1日に始まる決まり。渡航の時期にはまだ始まっていない');
    await expect(rules).toContainText('空港の保安検査：行き（アメリカの空港）');
    // The summary has what holds on the day of the trip only.
    const essentials = page.locator('#travel');
    await expect(essentials).toContainText('米国旅券の決まり。');
    await expect(essentials).not.toContainText('新しい書類');
    await expect(essentials).not.toContainText('日本国籍');
    await expect(page.getByText('食品はすべて申告する。').first()).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('are shown for an unlisted race in the country that was picked, and not when the search disagrees', async ({ page }) => {
    const unlisted = (venue: string): Briefing => ({
      ...BRIEFING,
      raceName: 'Outback Night Run',
      raceMeta: { registrationStatus: 'unknown', venue },
      input: { ...BRIEFING.input!, raceName: 'Outback Night Run', passportCountry: 'アメリカ', raceCountry: 'Australia' },
      travelRecord: record,
    });
    await seedBriefing(page, BRIEFING_ID, unlisted('Alice Springs, Northern Territory, Australia'));
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.locator('#rules')).toContainText('食品は申告');
    await expect(page.locator('#overview')).toContainText('開催地の危険情報を確かめていません');

    await seedBriefing(page, BRIEFING_ID, unlisted('Swakopmund, Namibia'));
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.locator('#overview')).toContainText('開催国の情報が一致していません');
    await expect(page.locator('#rules')).toHaveCount(0);
    await expect(page.locator('#booking')).toContainText('開催地を確認できていないため');
    await expect(page.locator('a[href*="booking.com"], a[href*="google.com/search"]')).toHaveCount(0);
  });

  test('a plan from before they were stored still opens, with the short rule', async ({ page }) => {
    await seedBriefing(page, BRIEFING_ID, BRIEFING);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.locator('#travel')).toContainText('入国（日本国籍）');
    await expect(page.locator('#rules')).toHaveCount(0);
  });
});

test.describe('travel date checks on the server', () => {
  const body = { raceName: 'x', raceCountry: 'unknown', departureCountry: '日本', departureCity: '東京', sport: 'marathon', passportCountry: '日本' };
  for (const travelDate of ['2020-01-01', '2027-99-99', '2027-02-30']) {
    test(`rejects ${travelDate} before anything is generated`, async ({ request }) => {
      const res = await request.post('/api/generate', { data: { ...body, travelDate } });
      expect(res.status()).toBe(400);
      expect((await res.json()).error).toContain('出発予定日');
    });
  }
});
