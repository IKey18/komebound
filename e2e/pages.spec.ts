import {
  expect,
  test,
  blockMapTiles,
  BRIEFING,
  BRIEFING_ID,
  expectNoA11yViolations,
  seedBriefing,
  trackConsoleErrors,
} from './helpers';

test.describe('pages', () => {
  test('home: form and examples', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('海外レースを');
    await expect(page.getByLabel(/レース名/)).toBeVisible();
    await page.getByRole('button', { name: /Berlin Marathon/ }).click();
    await expect(page.getByLabel(/レース名/)).toHaveValue('Berlin Marathon');
    expect(errors).toEqual([]);
  });

  test('home: race name suggestions come from the directory', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel(/レース名/).fill('berlin');
    await page.getByRole('button', { name: /BMW Berlin Marathon|Berlin Marathon/ }).first().click();
    await expect(page.getByLabel(/レース名/)).toHaveValue(/Berlin/);
  });

  test('races: filter and search the directory', async ({ page }) => {
    await page.goto('/races');
    const counter = page.getByText(/^\d+ races?/);
    const total = Number((await counter.textContent())!.match(/\d+/)![0]);
    expect(total).toBeGreaterThanOrEqual(40);

    await page.getByPlaceholder('大会名・都市・国で検索').fill('Kona');
    await expect(counter).not.toHaveText(`${total} races`);
    await page.getByRole('button', { name: /フィルタをリセット/ }).click();
    await expect(counter).toHaveText(`${total} races`);
  });

  test('races: world map shows a marker per race', async ({ page }) => {
    await blockMapTiles(page);
    await page.goto('/races');
    await page.getByRole('button', { name: /Map/ }).click();

    const markers = page.locator('.leaflet-marker-icon');
    await expect(markers.first()).toBeVisible();
    expect(await markers.count()).toBeGreaterThanOrEqual(40);

    await markers.first().click();
    await expect(page.locator('.leaflet-popup').getByRole('link', { name: /詳細/ })).toBeVisible();
  });

  test('race detail links into the planner', async ({ page }) => {
    await page.goto('/races');
    await page.locator('a[href^="/races/"]').first().click();
    await expect(page).toHaveURL(/\/races\/[a-z0-9-]+$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('race detail: travel essentials and prep timeline', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('/races/gold-coast-marathon');
    await expect(page.getByRole('heading', { name: '渡航の基本' })).toBeVisible();
    // Brisbane has no DST, so the July time difference is always +1h.
    await expect(page.getByText('日本より1時間進んでいる')).toBeVisible();
    await expect(page.getByText(/AUD/).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'レース日から逆算した準備' })).toBeVisible();
    await expect(page.getByText('RACE DAY')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('result page: dated prep timeline for a directory race', async ({ page }) => {
    await seedBriefing(page, BRIEFING_ID, BRIEFING);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    const travel = page.locator('#travel');
    await expect(travel).toContainText('日本より1時間進んでいる');
    await expect(travel).toContainText('ETA');
    // Race date 2027-07-04 is a Sunday.
    await expect(page.locator('#timeline')).toContainText('7/4(日)');
  });

  test('about and 404', async ({ page }) => {
    await page.goto('/about');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const res = await page.goto('/no-such-page');
    expect(res?.status()).toBe(404);
  });
});

test.describe('accessibility (axe, WCAG 2.1 AA, serious + critical)', () => {
  test('home', async ({ page }) => {
    await page.goto('/');
    await expectNoA11yViolations(page);
  });

  test('races', async ({ page }) => {
    await page.goto('/races');
    await expectNoA11yViolations(page);
  });

  test('about', async ({ page }) => {
    await page.goto('/about');
    await expectNoA11yViolations(page);
  });

  test('race detail', async ({ page }) => {
    await page.goto('/races/ironman-texas');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('result page', async ({ page }) => {
    await seedBriefing(page, BRIEFING_ID, BRIEFING);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
    await expectNoA11yViolations(page);
  });
});
