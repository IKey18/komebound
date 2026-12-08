import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// README images should show the real hero photos (tests replace them with a pixel).
process.env.E2E_REAL_IMAGES = '1';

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
