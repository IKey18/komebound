import {
  expect,
  test,
  BRIEFING,
  BRIEFING_ID,
  expectNoA11yViolations,
  fillForm,
  PROGRESS,
  seedBriefing,
  stubGeneration,
  stubSlowGeneration,
  trackConsoleErrors,
} from './helpers';

test.describe('plan generation', () => {
  test('creates a plan and opens the result page', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await stubGeneration(page, [...PROGRESS, { type: 'done', id: BRIEFING_ID, briefing: BRIEFING }]);

    await page.goto('/');
    await fillForm(page, 'Gold Coast Marathon');
    await page.getByRole('button', { name: /遠征プランを作成/ }).click();

    await expect(page).toHaveURL(`/briefing/${BRIEFING_ID}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Gold Coast Marathon');
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
    await expect(page.getByText('2027年7月4日').first()).toBeVisible();
    await expect(page.locator('a[href="https://goldcoastmarathon.com.au/enter/"]').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('shows live research progress while generating', async ({ page }) => {
    await stubSlowGeneration(
      page,
      [...PROGRESS, { type: 'done', id: BRIEFING_ID, briefing: BRIEFING }],
      1000,
    );

    await page.goto('/');
    await fillForm(page, 'Gold Coast Marathon');
    await page.getByRole('button', { name: /遠征プランを作成/ }).click();

    const progressbar = page.getByRole('progressbar');
    await expect(progressbar).toBeVisible();
    await expect(page.getByText('Researching')).toBeVisible();
    await expect(page.getByText('Gold Coast Marathon 2027 date registration')).toBeVisible();
    await expect(page.getByText('情報源 29 件を確認')).toBeVisible();
    await expect(page.getByText('Writing Your Plan')).toBeVisible();

    // The bar follows real events: it is further along once sections are being written.
    await expect
      .poll(async () => Number(await progressbar.getAttribute('aria-valuenow')))
      .toBeGreaterThan(50);
    await expectNoA11yViolations(page);

    await expect(page).toHaveURL(`/briefing/${BRIEFING_ID}`, { timeout: 15_000 });
  });

  test('reports a streamed error and keeps the form filled in', async ({ page }) => {
    await stubGeneration(page, [
      PROGRESS[0],
      { type: 'error', status: 503, error: '生成サーバーが混雑しています。1〜2分待ってからお試しください。' },
    ]);

    await page.goto('/');
    await fillForm(page, 'Gold Coast Marathon');
    await page.getByRole('button', { name: /遠征プランを作成/ }).click();

    await expect(page.getByText('生成サーバーが混雑しています')).toBeVisible();
    await expect(page.getByLabel(/レース名/)).toHaveValue('Gold Coast Marathon');
  });

  test('explains the rate limit', async ({ page }) => {
    await page.route('**/api/generate', (route) =>
      route.fulfill({
        status: 429,
        headers: { 'Retry-After': '1800' },
        json: { status: 'error', error: '生成回数の上限に達しました。約30分後にお試しください。' },
      }),
    );

    await page.goto('/');
    await fillForm(page, 'Gold Coast Marathon');
    await page.getByRole('button', { name: /遠征プランを作成/ }).click();

    await expect(page.getByText('生成回数の上限に達しました')).toBeVisible();
  });
});

test.describe('result page safety', () => {
  test('never renders javascript: URLs from generated content', async ({ page }) => {
    const id = 'aaaaaaaaaaaaaaaa';
    const hostile = structuredClone(BRIEFING);
    hostile.raceMeta = { ...hostile.raceMeta!, raceWebsite: 'javascript:alert(1)' };
    hostile.sections.visa.sources = ['javascript:alert(document.cookie)', 'https://immi.homeaffairs.gov.au/'];
    let dialogs = 0;
    page.on('dialog', (dialog) => {
      dialogs++;
      return dialog.dismiss();
    });
    await seedBriefing(page, id, hostile);

    await page.goto(`/briefing/${id}`);

    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
    await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
    await expect(page.locator('a[href="https://immi.homeaffairs.gov.au/"]').first()).toBeAttached();
    expect(dialogs).toBe(0);
  });

  test('tells the user when a shared plan does not exist', async ({ page }) => {
    await page.goto('/briefing/0123456789abcdef');
    await expect(page.getByText('遠征プランが見つかりませんでした')).toBeVisible();
  });
});
