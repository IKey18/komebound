import type { Page } from '@playwright/test';
import { PAGE_SIZE } from '../lib/race-filter';
import { ACTIVE_RACES } from '../lib/races';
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
    await expect(page.getByText('大会名を自動で入力しました')).toBeVisible();
  });

  test('home: race name suggestions come from the directory', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel(/レース名/).fill('berlin');
    const name = page.getByRole('combobox', { name: /レース名/ });
    await expect(name).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('option', { name: /Berlin Marathon/ }).first().click();
    await expect(name).toHaveValue(/Berlin/);

    // The same with the keyboard, and the list does not stay open behind other fields.
    await name.fill('ドイツ');
    await name.press('ArrowDown');
    await expect(page.getByRole('listbox', { name: '大会の候補' }).getByRole('option', { selected: true })).toHaveCount(1);
    await name.press('Enter');
    await expect(name).not.toHaveValue('ドイツ');
    await name.fill('ドイツ');
    await page.getByLabel(/出発都市/).focus();
    await expect(page.getByRole('listbox', { name: '大会の候補' })).toHaveCount(0);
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
    await expect(page.locator('#travel')).toContainText('VND');
    await expect(page.locator('#timeline')).toContainText('5/9(日)');
    // The records are shown with their evidence, next to the generated text.
    await expect(page.locator('#rules')).toContainText('45日以内はビザが要らない');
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

  /** Filters sit beside the list on desktop and in a sheet on phones. */
  async function openFilters(page: Page, isMobile: boolean) {
    if (!isMobile) return page.getByRole('complementary', { name: '絞り込み' });
    await page.getByRole('button', { name: /^絞り込み/ }).click();
    return page.getByRole('dialog', { name: '絞り込み' });
  }
  // Every row has the official link; races under a danger warning have no plan button.
  const rows = (page: Page) => page.getByRole('listitem').filter({ has: page.getByRole('link', { name: /^公式サイト：/ }) });

  /** The list opens with one page of rows. */
  const firstPage = (count: number) => Math.min(count, PAGE_SIZE);
  const german = ACTIVE_RACES.filter((r) => r.country === 'Germany');

  test('races: search in Japanese and clear one condition at a time', async ({ page, isMobile }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('/races');
    await expect(rows(page)).toHaveCount(firstPage(ACTIVE_RACES.length));

    // Country names in Japanese used to find nothing.
    await page.getByLabel('大会を検索').fill('ドイツ');
    await expect(rows(page)).toHaveCount(german.length);

    const germanMarathons = german.filter((r) => r.sport === 'marathon').length;
    const filters = await openFilters(page, isMobile);
    await filters.getByLabel('マラソン', { exact: false }).first().check();
    if (isMobile) await filters.getByRole('button', { name: `${germanMarathons}大会を表示` }).click();
    await expect(rows(page)).toHaveCount(germanMarathons);
    await expect(rows(page).filter({ hasText: 'Berlin Marathon' })).toHaveCount(1);

    await page.getByRole('button', { name: '「ドイツ」を外す' }).click();
    await expect(rows(page)).toHaveCount(firstPage(ACTIVE_RACES.filter((r) => r.sport === 'marathon').length));
    // The pressed button is gone; focus must not fall back to the top of the page.
    await expect(page.locator('#results-heading')).toBeFocused();
    await page.getByRole('button', { name: 'すべて解除' }).click();
    await expect(rows(page)).toHaveCount(firstPage(ACTIVE_RACES.length));
    expect(errors).toEqual([]);
  });

  test('races: conditions survive a visit to a race page', async ({ page, isMobile }) => {
    await page.goto('/races');
    const filters = await openFilters(page, isMobile);
    await filters.getByRole('button', { name: /^10月/ }).click();
    await filters.getByRole('button', { name: /^11月/ }).click();
    if (isMobile) await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/month=10,11$/);
    const count = firstPage(ACTIVE_RACES.filter((r) => r.month === 10 || r.month === 11).length);
    await expect(rows(page)).toHaveCount(count);

    await rows(page).first().getByRole('heading').getByRole('link').click();
    await expect(page).toHaveURL(/\/races\/[a-z0-9-]+$/);
    await page.goBack();
    await expect(rows(page)).toHaveCount(count);

    // The breadcrumb leads back to the same list, the header link to the full one.
    await rows(page).first().getByRole('heading').getByRole('link').click();
    await page.getByRole('navigation', { name: 'パンくずリスト' }).getByRole('link', { name: '大会一覧' }).click();
    await expect(rows(page)).toHaveCount(count);
    await page.getByRole('navigation', { name: 'メイン' }).getByRole('link', { name: '大会を探す' }).click();
    await expect(rows(page)).toHaveCount(firstPage(ACTIVE_RACES.length));
    await expect(page).toHaveURL(/\/races$/);
  });

  test('races: a link with conditions opens filtered and sorted', async ({ page }) => {
    await page.goto('/races?sport=marathon&region=asia&sort=near');
    await expect(rows(page).first()).toContainText('韓国');
    await expect(page.getByRole('button', { name: 'アジアを外す' })).toBeVisible();
    await page.getByLabel('並び順').selectOption({ label: '1月から順' });
    await expect(rows(page).first()).toContainText(/^1月/);
  });

  test('races: an empty result offers a way out', async ({ page }) => {
    await page.goto('/races?q=ソウル&month=9');
    await expect(page.getByText('条件に合う大会がありません')).toBeVisible();
    await page.getByRole('button', { name: /^開催月を外す/ }).click();
    await expect(page.getByRole('link', { name: 'プランを作る：Seoul Marathon', exact: true })).toBeVisible();

    await page.getByLabel('大会を検索').fill('パリマラソン');
    await page.getByRole('link', { name: '「パリマラソン」でプランを作る' }).click();
    await expect(page.getByLabel(/レース名/)).toHaveValue('パリマラソン');
  });

  test('races: the first rows are in the HTML without JavaScript, every race in the sitemap', async ({ request }) => {
    const html = await (await request.get('/races')).text();
    const linked = ACTIVE_RACES.filter((race) => html.includes(`href="/races/${race.slug}"`));
    expect(linked).toHaveLength(Math.min(ACTIVE_RACES.length, PAGE_SIZE));
    const sitemap = await (await request.get('/sitemap.xml')).text();
    for (const race of ACTIVE_RACES) expect(sitemap, race.slug).toContain(`/races/${race.slug}</loc>`);
  });

  test('races: world map shows every race and follows the filters', async ({ page }) => {
    await blockMapTiles(page);
    await page.goto('/races');
    await page.getByRole('button', { name: '地図' }).click();

    const markers = page.locator('.leaflet-marker-icon');
    await expect(markers.first()).toBeVisible();
    // Races in one city share a marker, so there are fewer than races, but no more than towns.
    const shown = await markers.count();
    expect(shown).toBeGreaterThan(ACTIVE_RACES.length * 0.7);
    expect(shown).toBeLessThan(ACTIVE_RACES.length);

    await page.getByLabel('大会を検索').fill('Singapore');
    await expect(markers).toHaveCount(1);
    await markers.first().click();
    const popup = page.locator('.leaflet-popup');
    await expect(popup.getByRole('link', { name: '詳細を見る' })).toHaveCount(2);
    await expect(popup.getByRole('link', { name: 'プランを作る' }).first()).toHaveAttribute('href', /^\/\?race=.*Singapore/);
    // Nothing may cover the buttons (the legend used to, on phones).
    await popup.getByRole('link', { name: 'プランを作る' }).first().click();
    await expect(page.getByLabel(/レース名/)).toHaveValue(/Singapore/);
  });

  test('races: a row leads to the planner with the race filled in', async ({ page }) => {
    await page.goto('/races?q=valencia');
    await page.getByRole('link', { name: 'プランを作る：Valencia Marathon' }).click();
    await expect(page.getByLabel(/レース名/)).toHaveValue('Valencia Marathon');
    await expect(page.getByRole('button', { name: 'マラソン', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });

  test('race detail: travel essentials and prep timeline', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('/races/gold-coast-marathon');
    await expect(page.getByRole('heading', { name: '渡航の基本' })).toBeVisible();
    // Brisbane has no DST, so the July time difference is always +1h.
    await expect(page.getByText('日本より1時間進んでいる')).toBeVisible();
    await expect(page.getByRole('link', { name: '公式サイト', exact: true })).toBeVisible();
    await expect(page.getByText(/AUD/).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'レース日から逆算した準備' })).toBeVisible();
    await expect(page.getByText('RACE DAY')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('race detail: a territory whose entry rules nobody has checked says so and still leads to a plan', async ({ page }) => {
    await page.goto('/races/grand-raid-reunion');
    await expect(page.getByText('レユニオン（フランス）の入国条件は、まだ確認していません')).toBeVisible();
    await expect(page.getByRole('link', { name: '外務省の海外安全ホームページで確認' })).toHaveAttribute('href', 'https://www.anzen.mofa.go.jp/');
    await expect(page.getByText('時差', { exact: true }).first()).toBeVisible();
    await expect(page.locator('a[href*="race="]').first()).toBeVisible();
  });

  test('race detail: the entry and customs rules come with their state, date and source', async ({ page }) => {
    await page.goto('/races/buriram-marathon');
    const rules = page.getByRole('region', { name: '入国と持ち込み' });
    await expect(rules).toContainText('入国の条件（日本の普通旅券）');
    await expect(rules).toContainText('空港の保安検査：行き（日本の空港）');
    await expect(rules).toContainText('空港の保安検査：帰り（タイの空港）');
    // The province has several levels, by distance from the border.
    await expect(rules).toContainText('開催地のレベルは確認できていません');
    await expect(rules.getByRole('link', { name: '外務省 海外安全ホームページ' })).toHaveAttribute('href', /^https:\/\/www\.anzen\.mofa\.go\.jp\//);
    await expect(page.locator('a[href*="race="]').first()).toBeVisible();
  });

  test('a race in an area of danger level 2 is listed with a warning, and no plan can be made', async ({ page }) => {
    await page.goto('/races?q=Dubai');
    const row = page.getByRole('listitem').filter({ hasText: 'Dubai Marathon' });
    await expect(row).toContainText('危険レベル2');
    await expect(row.getByRole('link', { name: /プランを作る/ })).toHaveCount(0);
    await expectNoA11yViolations(page);

    await page.goto('/races/dubai-marathon');
    const warning = page.getByRole('note', { name: '危険情報' });
    await expect(warning).toContainText('不要不急の渡航は止めてください');
    await expect(warning.getByRole('link')).toHaveAttribute('href', /^https:\/\/www\.anzen\.mofa\.go\.jp\//);
    await expect(page.locator('main a[href*="race="]')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'レース日から逆算した準備' })).toHaveCount(0);
    await expectNoA11yViolations(page);

    await page.goto('/?race=Dubai%20Marathon&sport=marathon');
    await expect(page.getByRole('note', { name: '危険情報' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'プランは作れません' })).toBeDisabled();
  });

  test('home: a place at danger level 2 in the name of an unlisted race stops the form', async ({ page }) => {
    await page.goto('/');
    const name = page.locator('#raceName');
    await name.fill('Wadi Rum Night Run');
    await expect(page.getByRole('note', { name: '危険情報' })).toContainText('ヨルダン');
    await expect(page.getByRole('button', { name: 'プランは作れません' })).toBeDisabled();
  });

  test('home: an unlisted race asks for its country and checks the level there', async ({ page }) => {
    await page.goto('/');
    const country = page.getByLabel(/開催国/);
    await page.locator('#raceName').fill('Berlin Marathon');
    await page.locator('#raceName').press('Escape');
    await expect(country).toHaveCount(0);
    await page.locator('#raceName').fill('Windhoek City Run');
    await expect(country).toBeVisible();
    await expect(country).toHaveAttribute('required', '');
    await country.selectOption({ label: 'ヨルダン' });
    await expect(page.getByRole('note', { name: '危険情報' })).toContainText('ヨルダン');
    await expect(page.getByRole('button', { name: 'プランは作れません' })).toBeDisabled();
    await country.selectOption({ label: 'この中に無い・分からない' });
    await expect(page.getByRole('button', { name: '遠征プランを作成' })).toBeEnabled();
    await expectNoA11yViolations(page);
  });

  test('races: what is typed before the page is ready is kept', async ({ page }) => {
    // Hold every script back, as a slow device would, and type into the prerendered page.
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/_next/static/chunks/**', async (route) => {
      await held;
      await route.continue();
    });
    await page.goto('/races', { waitUntil: 'commit' });
    const box = page.getByLabel('大会を検索');
    await box.click();
    await page.keyboard.type('Berlin');
    release();
    await expect(page).toHaveURL(/q=Berlin/);
    await expect(box).toHaveValue('Berlin');
    await expect(box).toBeFocused();
    await page.keyboard.type(' M');
    await expect(box).toHaveValue('Berlin M');
  });

  test('ended races keep their page, which says so and offers no plan', async ({ page, request }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('/races/ironman-arizona');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('IRONMAN Arizona');
    await expect(page.getByRole('note')).toContainText('この大会は開催を終了しています');
    await expect(page.getByRole('link', { name: /情報元を見る/ })).toHaveAttribute('href', /^https:/);
    // The footer links to the planner on every page.
    await expect(page.locator('main').getByRole('link', { name: /遠征プランを作る/ })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: '渡航の基本' })).toHaveCount(0);
    await expectNoA11yViolations(page);

    await page.goto('/races/ironman-world-championship-nice');
    await page.getByRole('link', { name: /コナ.*を見る/ }).click();
    await expect(page).toHaveURL(/\/races\/ironman-world-championship-kona$/);
    await expect(page.locator('main').getByRole('link', { name: /遠征プランを作る/ }).first()).toBeVisible();
    expect(errors).toEqual([]);

    const sitemap = await (await request.get('/sitemap.xml')).text();
    expect(sitemap).not.toContain('ironman-arizona');
    expect((await request.get('/races/ironman-arizona/opengraph-image')).status()).toBe(200);
  });

  test('ended races are named, not offered, in search and in the form', async ({ page }) => {
    await page.goto('/races?q=ironman arizona');
    await expect(page.getByText('条件に合う大会がありません')).toBeVisible();
    await expect(page.getByText('開催を終了した大会')).toBeVisible();
    await expect(page.getByRole('link', { name: 'IRONMAN Arizona' })).toHaveAttribute('href', '/races/ironman-arizona');
    await expect(page.getByRole('link', { name: /「ironman arizona」でプランを作る/i })).toHaveCount(0);

    await page.goto('/');
    await page.getByLabel(/レース名/).fill('IRONMAN Arizona');
    await expect(page.getByRole('listbox', { name: '大会の候補' })).toHaveCount(0);
    await expect(page.getByRole('status')).toContainText('開催を終了しています');
    await expectNoA11yViolations(page);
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

    for (const path of ['/', '/races', '/races/ironman-texas', '/compare', '/compare?a=ironman-texas&b=ironman-cozumel', '/sample', '/about', '/briefing/berlin0000000000']) {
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

  test('compare: from a race page to two races side by side', async ({ page }) => {
    const errors = trackConsoleErrors(page);
    await page.goto('/races/ironman-texas');
    await page.getByRole('link', { name: '他の大会と比べる' }).click();
    await expect(page.getByLabel('1つ目の大会')).toHaveValue('IRONMAN Texas');
    await expect(page.getByRole('heading', { name: 'IRONMAN Texasと条件の近い大会' })).toBeVisible();

    await page.getByLabel('2つ目の大会').fill('コスメル');
    await page.getByRole('option', { name: /^IRONMAN Cozumel/ }).click();
    await page.getByRole('button', { name: '比べる' }).click();
    await expect(page).toHaveURL(/\/compare\?a=.+&b=ironman-cozumel$/);
    await expect(page.locator('[data-row="place"]')).toContainText('アメリカ・テキサス州ザ・ウッドランズ');
    await expect(page.locator('[data-row="place"]')).toContainText('メキシコ・コスメル');
    await expect(page.locator('[data-row="entry"] a').first()).toHaveAttribute('href', /^https:/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expectNoA11yViolations(page);
    expect(errors).toEqual([]);
  });

  test('compare: what cannot be compared is said, and a dangerous place gets no plan button', async ({ page }) => {
    await page.goto('/compare?a=berlin-marathon&b=No%20Such%20Run');
    await expect(page.locator('main').getByRole('alert')).toContainText('「No Such Run」は大会一覧に見つかりません');
    await page.goto('/compare?a=berlin-marathon&b=berlin-marathon');
    await expect(page.locator('main').getByRole('alert')).toContainText('同じ大会');

    await page.goto('/compare?a=berlin-marathon&b=dubai-marathon');
    await expect(page.getByRole('note', { name: '危険情報' })).toContainText('不要不急の渡航は止めてください');
    await expect(page.getByRole('link', { name: 'プランを作る：Berlin Marathon' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'プランを作る：Dubai Marathon' })).toHaveCount(0);

    await page.goto('/compare');
    await page.getByRole('link', { name: 'Berlin Marathon と Chicago Marathon' }).click();
    await expect(page.locator('[data-row="offset"]')).toContainText('日本より');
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

  test('races: filter sheet and empty result', async ({ page, isMobile }) => {
    await page.goto('/races?sport=marathon&month=9');
    if (isMobile) {
      await page.getByRole('button', { name: /^絞り込み/ }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    }
    await expectNoA11yViolations(page);
    await page.goto('/races?q=zzz&sport=marathon');
    await expect(page.getByText('条件に合う大会がありません')).toBeVisible();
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
