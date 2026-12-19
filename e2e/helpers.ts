import { readFileSync } from 'fs';
import path from 'path';
import { expect, Page, test as base } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type { Briefing } from '../lib/types';
import type { GenerateEvent } from '../lib/generate-events';

/** 1×1 dark PNG. */
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

/**
 * Every test gets a page with two outside dependencies answered locally:
 * - Vercel Web Analytics loads /_vercel/insights/script.js, which only exists on Vercel.
 * - Hero photos go through next/image, which fetches them from Unsplash and resizes them on
 *   the test server. With several workers that made `page.goto` wait 20 s+ for the load
 *   event and time out; the photos are decoration, so a pixel stands in (except for
 *   `npm run screenshots`, which sets E2E_REAL_IMAGES).
 */
export const test = base.extend({
  // Named `provide` (not `use`) so the React hooks lint rule does not mistake it for a hook.
  page: async ({ page }, provide) => {
    await page.route('**/_vercel/insights/**', (route) =>
      route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }),
    );
    if (!process.env.E2E_REAL_IMAGES) {
      await page.route('**/_next/image?url=https*', (route) =>
        route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL }),
      );
    }
    await provide(page);
  },
});
export { expect };

/** A real generation (Gold Coast Marathon, from Tokyo), saved as a fixture. */
export const BRIEFING: Briefing = JSON.parse(
  readFileSync(path.join(__dirname, '..', 'data', 'sample-briefing.json'), 'utf8'),
);
/** Stored by global-setup.ts. Not a real ID, so it never touches a plan somebody made. */
export const BRIEFING_ID = 'e2e0'.repeat(8);

export const PROGRESS: GenerateEvent[] = [
  { type: 'search', query: 'Gold Coast Marathon 2027 date registration' },
  { type: 'sources', count: 10 },
  { type: 'search', query: 'Australia ETA Japanese passport requirement' },
  { type: 'sources', count: 20 },
  { type: 'search', query: 'Gold Coast July average temperature humidity' },
  { type: 'sources', count: 29 },
  { type: 'section', key: 'visa' },
  { type: 'section', key: 'flight' },
  { type: 'section', key: 'accommodation' },
  { type: 'section', key: 'food' },
];

export function ndjson(events: GenerateEvent[]): string {
  return events.map((event) => JSON.stringify(event) + '\n').join('');
}

/** Answers POST /api/generate with a complete NDJSON stream (all events at once). */
export async function stubGeneration(page: Page, events: GenerateEvent[]) {
  await page.route('**/api/generate', (route) =>
    route.fulfill({
      status: 200,
      headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8' },
      body: ndjson(events),
    }),
  );
}

/**
 * Replaces fetch('/api/generate') in the page with a stream that releases one event every
 * `intervalMs`, so the live progress screen can be observed. `route.fulfill` cannot
 * stream, which is why this runs in the page instead. With `keepOpen` the stream never
 * ends, which holds the progress screen in place.
 */
export async function stubSlowGeneration(
  page: Page,
  events: GenerateEvent[],
  intervalMs: number,
  { keepOpen = false } = {},
) {
  await page.addInitScript(
    ({ lines, intervalMs, keepOpen }) => {
      const realFetch = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        if (String(input) !== '/api/generate') return realFetch(input, init);
        const encoder = new TextEncoder();
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            lines.forEach((line, i) => {
              setTimeout(() => {
                controller.enqueue(encoder.encode(line + '\n'));
                if (i === lines.length - 1 && !keepOpen) controller.close();
              }, (i + 1) * intervalMs);
            });
          },
        });
        return new Response(body, {
          headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8' },
        });
      };
    },
    { lines: events.map((e) => JSON.stringify(e)), intervalMs, keepOpen },
  );
}

/** Puts a briefing where the result page looks first, as a finished generation does. */
export async function seedBriefing(page: Page, id: string, briefing: Briefing) {
  await page.addInitScript(
    ({ id, briefing }) => sessionStorage.setItem(`briefing_${id}`, JSON.stringify(briefing)),
    { id, briefing },
  );
}

/** Map tiles come from openstreetmap.org; keep tests off the network. */
export async function blockMapTiles(page: Page) {
  await page.route('https://tile.openstreetmap.org/**', (route) => route.abort());
}

export async function fillForm(page: Page, raceName: string, city = '東京') {
  await page.getByLabel(/レース名/).fill(raceName);
  await page.getByLabel(/レース名/).press('Escape');
  await page.getByLabel(/出発都市/).fill(city);
}

export async function expectNoA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const serious = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(
    serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes[0]?.target.join(' ')}`),
  ).toEqual([]);
}

/** Collects console errors and failed requests; call before navigation, assert after. */
export function trackConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => {
    // A failed request is reported below with its URL; the console line has none.
    if (msg.type() === 'error' && !msg.text().startsWith('Failed to load resource')) {
      errors.push(msg.text());
    }
  });
  page.on('response', (res) => {
    // Only the app's own requests: third parties (e.g. the favicon service for a source
    // site without an icon) may 404 and still serve a fallback image.
    const sameOrigin = new URL(res.url()).origin === new URL(page.url() || res.url()).origin;
    if (sameOrigin && res.status() >= 400) errors.push(`${res.status()} ${res.url()}`);
  });
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
}
