import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/** `npm run screenshots` — regenerates the README images in docs/screenshots/. */
export default defineConfig({
  ...base,
  testIgnore: undefined,
  testMatch: /screenshots\.spec\.ts/,
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  projects: [{ name: 'screenshots', use: { browserName: 'chromium' } }],
});
