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
});
