import { defineConfig, devices } from '@playwright/test';

const PORT = 3200;

/**
 * End-to-end tests run against a production build (`npm run build` first). Generation is
 * stubbed in the browser, so the suite needs no API key and spends nothing.
 */
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  testIgnore: /screenshots\.spec\.ts/,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // The progress test replays a stream at one event per second.
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run start -- -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      // The server never calls the API in these tests; the key only has to exist. Never a real
      // one, even if the shell or .env.local has it: a mistake here would cost money.
      ANTHROPIC_API_KEY: 'sk-ant-e2e-placeholder',
      UPSTASH_REDIS_REST_URL: '',
      UPSTASH_REDIS_REST_TOKEN: '',
      NEXT_PUBLIC_APP_URL: `http://localhost:${PORT}`,
    },
  },
});
