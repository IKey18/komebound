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
    await expect(page.getByText('情報を検索中')).toBeVisible();
    await expect(page.getByText('Gold Coast Marathon 2027 date registration')).toBeVisible();
    await expect(page.getByText('情報源 29 件を確認')).toBeVisible();
    await expect(page.getByText('プランを作成中')).toBeVisible();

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

  test('a lost connection is explained in Japanese, on screen, and can be retried', async ({ page }) => {
    await page.route('**/api/generate', (route) => route.abort('internetdisconnected'));
    await page.goto('/');
    await fillForm(page, 'Gold Coast Marathon');
    const submit = page.getByRole('button', { name: /遠征プランを作成/ });
    await submit.click();

    const alert = page.getByRole('alert').filter({ hasText: 'プランを作成できませんでした' });
    await expect(alert).toContainText('通信が切れました');
    await expect(alert).not.toContainText('fetch');
    // On phones the message used to appear below the fold.
    await expect(alert).toBeInViewport({ ratio: 1 });
    await expect(alert).toBeFocused();

    await page.unroute('**/api/generate');
    await stubGeneration(page, [{ type: 'done', id: BRIEFING_ID, briefing: BRIEFING }]);
    await submit.click();
    await expect(page).toHaveURL(`/briefing/${BRIEFING_ID}`);
  });

  test('a finished plan opens even when the browser cannot store it', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError');
      };
    });
    await page.route('**/api/briefing/**', (route) =>
      route.fulfill({ json: { status: 'success', briefing: BRIEFING } }),
    );
    await stubGeneration(page, [{ type: 'done', id: BRIEFING_ID, briefing: BRIEFING }]);
    await page.goto('/');
    await fillForm(page, 'Gold Coast Marathon');
    await page.getByRole('button', { name: /遠征プランを作成/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: BRIEFING.raceName })).toBeVisible();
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


  test('says "try again later", not "not found", while storage is down', async ({ page }) => {
    await page.route('**/api/briefing/**', (route) =>
      route.fulfill({ status: 503, json: { status: 'error', error: 'Storage unavailable' } }),
    );
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.getByRole('heading', { name: '共有プランを一時的に開けません' })).toBeVisible();
    await expect(page.getByText('遠征プランが見つかりませんでした')).toHaveCount(0);
  });
});

test.describe('shared links', () => {
  const MISSING_ID = '0'.repeat(32);

  test('open the stored plan for whoever has the link, but not for search engines', async ({ page }) => {
    const res = await page.goto(`/briefing/${BRIEFING_ID}`);
    expect(res!.status()).toBe(200);
    expect(res!.headers()['x-robots-tag']).toContain('noindex');
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('a plan that does not exist is a 404 that says so', async ({ page, request }) => {
    const res = await page.goto(`/briefing/${MISSING_ID}`);
    expect(res!.status()).toBe(404);
    await expect(page.getByText('遠征プランが見つかりませんでした')).toBeVisible();
    expect((await request.get(`/api/briefing/${MISSING_ID}`)).status()).toBe(404);
  });

  test('a plan the store has deleted still opens where it was read before', async ({ page }) => {
    await page.addInitScript(
      ({ id, briefing }) => localStorage.setItem(`komebound_plan_${id}`, JSON.stringify(briefing)),
      { id: MISSING_ID, briefing: BRIEFING },
    );
    const res = await page.goto(`/briefing/${MISSING_ID}`);
    expect(res!.status()).toBe(404);
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
  });

  test('every answer carries the security headers', async ({ request }) => {
    for (const path of ['/', '/races', `/briefing/${BRIEFING_ID}`, '/api/health', '/no-such-page']) {
      const headers = (await request.get(path)).headers();
      expect(headers['content-security-policy'], path).toContain("frame-ancestors 'none'");
      expect(headers['x-content-type-options'], path).toBe('nosniff');
      expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
      expect(headers['x-powered-by'], path).toBeUndefined();
    }
    // Race pages are for everyone, search engines included.
    expect((await request.get('/races')).headers()['x-robots-tag']).toBeUndefined();
  });
});

test.describe('recent plans', () => {
  test('open from this device while storage is down', async ({ page }) => {
    await page.addInitScript(
      ({ id, briefing }) => {
        const entry = { id, raceName: briefing.raceName, sport: 'marathon', viewedAt: '2026-12-01T00:00:00Z' };
        localStorage.setItem('komebound_history', JSON.stringify([entry]));
        localStorage.setItem(`komebound_plan_${id}`, JSON.stringify(briefing));
      },
      { id: BRIEFING_ID, briefing: BRIEFING },
    );
    let serverReads = 0;
    await page.route('**/api/briefing/**', (route) => {
      serverReads++;
      return route.fulfill({ status: 503, json: { status: 'error' } });
    });

    await page.goto('/');
    // By href: the sample card on the home page names the same race.
    await page.locator(`a[href="/briefing/${BRIEFING_ID}"]`).click();

    await expect(page).toHaveURL(new RegExp(`/briefing/${BRIEFING_ID}$`));
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
    expect(serverReads).toBe(0);
  });

  test('a freshly generated plan is kept for later', async ({ page }) => {
    await seedBriefing(page, BRIEFING_ID, BRIEFING);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);

    const kept = await page.evaluate((id) => localStorage.getItem(`komebound_plan_${id}`), BRIEFING_ID);
    expect(JSON.parse(kept!).raceName).toBe(BRIEFING.raceName);
  });
});

test.describe('copying the shared URL', () => {
  const copyButton = { name: 'URLをコピー' };

  test('confirms the copy and shows the URL', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text: string) => void ((window as Window & { copied?: string }).copied = text) },
      });
    });
    await seedBriefing(page, BRIEFING_ID, BRIEFING);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await page.getByRole('button', copyButton).click();

    await expect(page.getByText('URLをコピーしました')).toBeVisible();
    await expect(page.getByLabel('共有URL')).toHaveValue(page.url());
    expect(await page.evaluate(() => (window as Window & { copied?: string }).copied)).toBe(page.url());
  });

  test('shows the URL to copy by hand when the browser refuses', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: () => Promise.reject(new DOMException('denied', 'NotAllowedError')) },
      });
      document.execCommand = () => false;
    });
    await seedBriefing(page, BRIEFING_ID, BRIEFING);
    await page.goto(`/briefing/${BRIEFING_ID}`);
    await page.getByRole('button', copyButton).click();

    await expect(page.getByText('自動でコピーできませんでした')).toBeVisible();
    const field = page.getByLabel('共有URL');
    await expect(field).toHaveValue(page.url());
    await field.focus();
    expect(await field.evaluate((el: HTMLInputElement) => el.selectionEnd)).toBe(page.url().length);
    await expectNoA11yViolations(page);
  });
});
