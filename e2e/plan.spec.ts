import type { Page } from '@playwright/test';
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
    await expect(page.getByLabel('大会エントリー確認')).toBeChecked();

    await page.reload();
    await expect(page.getByLabel('大会エントリー確認')).toBeChecked();
    await expect(next).toContainText('宿を押さえる');

    await page.getByLabel('大会エントリー確認').uncheck();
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
    await page.goto('/sample');
    const topic = page.locator('#section-food');
    await topic.getByRole('button').first().click();
    await expect(topic.getByText('Woolworths')).toBeHidden();
    await page.emulateMedia({ media: 'print' });
    await expect(topic.getByText('Woolworths')).toBeVisible();
    await expect(page.getByRole('button', { name: 'URLをコピー' })).toBeHidden();
  });

  test('says which information is official, unconfirmed or without a source', async ({ page }) => {
    await page.goto('/sample');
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

  test('a plan for an ended race says so', async ({ page }) => {
    await open(page, { ...vietnam({ venue: 'Tempe, Arizona, USA' }), raceName: 'IRONMAN Arizona' });
    await expect(issues(page)).toContainText('この大会は開催を終了しています');
    await expect(page.locator('a[href*="booking.com"]')).toHaveCount(0);
  });
});

test.describe('travel date checks on the server', () => {
  const body = { raceName: 'x', departureCountry: '日本', departureCity: '東京', sport: 'marathon', passportCountry: '日本' };
  for (const travelDate of ['2020-01-01', '2027-99-99', '2027-02-30']) {
    test(`rejects ${travelDate} before anything is generated`, async ({ request }) => {
      const res = await request.post('/api/generate', { data: { ...body, travelDate } });
      expect(res.status()).toBe(400);
      expect((await res.json()).error).toContain('出発予定日');
    });
  }
});
