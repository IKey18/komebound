import { devices } from '@playwright/test';
import {
  expect,
  fillForm,
  PROGRESS,
  stubSlowGeneration,
  test,
} from './helpers';

const OUT = 'docs/screenshots';
const desktop = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };

test.describe('desktop', () => {
  test.use(desktop);

  test('home', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: `${OUT}/home.png` });
  });

  test('live progress', async ({ page }) => {
    // No `done` event and an open stream: the screen stays on "writing".
    await stubSlowGeneration(page, PROGRESS, 150, { keepOpen: true });
    await page.goto('/');
    await fillForm(page, 'Gold Coast Marathon');
    await page.getByRole('button', { name: /遠征プランを作成/ }).click();
    await expect(page.getByText('プランを作成中')).toBeVisible();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/progress.png` });
  });

  test('result page', async ({ page }) => {
    await page.goto('/sample');
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: `${OUT}/briefing.png` });
    await page.locator('#section-apps').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${OUT}/briefing-apps.png` });
    await page.evaluate(() => {
      document.getElementById('travel')!.scrollIntoView();
      window.scrollBy(0, -90);
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/briefing-travel.png` });
  });

  test('race guide', async ({ page }) => {
    await page.goto('/races/berlin-marathon');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: `${OUT}/race-guide.png` });
    await page.evaluate(() => {
      document.getElementById('timeline-heading')!.scrollIntoView();
      window.scrollBy(0, -90);
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/race-jetlag.png` });
  });

  test('home sections', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      document.getElementById('how-heading')!.scrollIntoView();
      window.scrollBy(0, -90);
    });
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/home-sample.png` });
  });

  test('two races side by side', async ({ page }) => {
    await page.goto('/compare?a=berlin-marathon&b=chicago-marathon');
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: `${OUT}/compare.png` });
  });

  test('race map', async ({ page }) => {
    await page.goto('/races');
    await page.getByRole('button', { name: '地図' }).click();
    await page.locator('.leaflet-marker-icon').first().waitFor();
    await page.locator('.leaflet-container').scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: `${OUT}/races-map.png` });
  });
});

test.describe('mobile', () => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- dropped: not allowed inside a describe
  const { defaultBrowserType: _ignored, ...pixel7 } = devices['Pixel 7'];
  test.use({ ...pixel7, deviceScaleFactor: 2 });

  test('result page (mobile)', async ({ page }) => {
    await page.goto('/sample');
    await expect(page.locator('[id^="section-"]')).toHaveCount(9);
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: `${OUT}/mobile-briefing.png` });
  });
});
