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

    await expect(page.getByRole('heading', { level: 1 })).toContainText('走りに行こう');
    await expect(page.getByLabel(/レース名/)).toBeVisible();
    await page.getByRole('button', { name: /Berlin Marathon/ }).click();
    await expect(page.getByLabel(/レース名/)).toHaveValue('Berlin Marathon');
    expect(errors).toEqual([]);
  });

  test('home: the main button is on the first screen of a laptop', async ({ page, isMobile }) => {
    test.skip(isMobile, 'stacked form on phones');
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: '遠征プランを作成' })).toBeInViewport({ ratio: 1 });
  });

  test('home: a race page fills in the form', async ({ page }) => {
    await page.goto('/?race=Berlin%20Marathon&sport=marathon');
    await expect(page.getByLabel(/レース名/)).toHaveValue('Berlin Marathon');
    await expect(page.getByRole('button', { name: 'マラソン', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('大会一覧から自動入力しました')).toBeVisible();
  });

  test('home: race name suggestions come from the directory', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel(/レース名/).fill('berlin');
    await page.getByRole('button', { name: /BMW Berlin Marathon|Berlin Marathon/ }).first().click();
    await expect(page.getByLabel(/レース名/)).toHaveValue(/Berlin/);
  });

  test('home: upcoming races, sample preview and FAQ', async ({ page }) => {
    await page.goto('/');
    const upcoming = page.locator('section[aria-labelledby="upcoming-heading"] li a');
    await expect(upcoming).toHaveCount(6);
    // Each photo says which place it shows.
    await expect(upcoming.first().getByRole('img')).toHaveAttribute('alt', /.+/);
    await expect(upcoming.first()).toHaveAttribute('href', /^\/races\/[a-z0-9-]+$/);

    const faq = page.locator('details').first();
    await faq.locator('summary').click();
    await expect(faq.locator('p')).toBeVisible();

    await page.getByRole('link', { name: 'サンプルを見る' }).click();
    await expect(page).toHaveURL(/\/sample$/);
  });

  test('sample: renders the full plan without generating', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    let generated = false;
    await page.route('**/api/generate', (route) => {
      generated = true;
      return route.abort();
    });
    await page.goto('/sample');
    await expect(page.getByRole('note')).toContainText('実際の出力例');
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
    await expect(page.locator('#travel')).toContainText('AUD');
    await expect(page.locator('#timeline')).toContainText('7/4(日)');
    expect(generated).toBe(false);
    expect(errors).toEqual([]);
  });

  test.describe('sample in another time zone', () => {
    // The page is prerendered; a browser in a different zone must not hit a hydration mismatch.
    test.use({ timezoneId: 'America/New_York' });
    test('hydrates cleanly', async ({ page }) => {
      const errors = trackConsoleErrors(page);
      await page.goto('/sample');
      await expect(page.getByText(/レースまで|開催済み/).first()).toBeVisible();
      expect(errors).toEqual([]);
    });
  });

  test('races: filter and search the directory', async ({ page }) => {
    await page.goto('/races');
    const counter = page.getByText(/^\d+大会/);
    const total = Number((await counter.textContent())!.match(/\d+/)![0]);
    expect(total).toBeGreaterThanOrEqual(40);

    await page.getByPlaceholder('大会名・都市・国で検索').fill('Kona');
    await expect(counter).not.toHaveText(new RegExp(`^${total}大会`));
    await page.getByRole('button', { name: '条件をリセット' }).click();
    await expect(counter).toHaveText(new RegExp(`^${total}大会`));
  });

  test('races: world map shows a marker per race', async ({ page }) => {
    await blockMapTiles(page);
    await page.goto('/races');
    await page.getByRole('button', { name: '地図' }).click();

    const markers = page.locator('.leaflet-marker-icon');
    await expect(markers.first()).toBeVisible();
    expect(await markers.count()).toBeGreaterThanOrEqual(40);

    await markers.first().click();
    await expect(page.locator('.leaflet-popup').getByRole('link', { name: '詳細を見る' })).toBeVisible();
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

  test('metadata routes: manifest, icons, per-race OG image', async ({ request }) => {
    const manifest = await request.get('/manifest.webmanifest');
    expect(manifest.ok()).toBe(true);
    expect((await manifest.json()).short_name).toBe('KomeBound');

    for (const path of ['/icon', '/apple-icon', '/races/ironman-texas/opengraph-image']) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      expect(res.headers()['content-type'], path).toBe('image/png');
    }

    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).toContain('/sample');
  });

  test('no page scrolls sideways', async ({ page }) => {
    // A result page for a race with a big time difference, so the jet-lag table renders.
    const berlin = { ...BRIEFING, raceName: 'BMW Berlin Marathon', raceMeta: { ...BRIEFING.raceMeta!, raceDate: '2027-09-26' } };
    await seedBriefing(page, 'berlin0000000000', berlin);

    for (const path of ['/', '/races', '/races/ironman-texas', '/sample', '/about', '/briefing/berlin0000000000']) {
      await page.goto(path);
      await expect(page.locator('main')).toBeVisible();
      if (path.startsWith('/briefing')) await expect(page.getByRole('list', { name: '時差調整のスケジュール' })).toBeVisible();
      const { scroll, client } = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(scroll, path).toBeLessThanOrEqual(client);
    }
  });

  test('about and 404', async ({ page }) => {
    await page.goto('/about');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const res = await page.goto('/no-such-page');
    expect(res?.status()).toBe(404);
  });
});

test.describe('accessibility (axe, WCAG 2.2 AA, serious + critical)', () => {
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

  test('sample', async ({ page }) => {
    await page.goto('/sample');
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
    await expectNoA11yViolations(page);
  });

  test('result page', async ({ page }) => {
    await seedBriefing(page, BRIEFING_ID, BRIEFING);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
    await expectNoA11yViolations(page);
  });
});
