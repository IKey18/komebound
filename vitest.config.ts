import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  // A few tests render a server component; Next compiles JSX itself.
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    environment: 'node',
    include: ['lib/**/*.test.ts', 'test/**/*.test.ts', 'eval/**/*.test.ts', 'race-tools/**/*.test.ts', 'travel-tools/**/*.test.ts'],
    // A few tests read hundreds of data files, which takes seconds on a busy computer.
    testTimeout: 20_000,
    // No test may reach the paid API, whatever the shell has set.
    env: { ANTHROPIC_API_KEY: '' },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['lib/**/*.ts'],
      exclude: ['lib/**/*.test.ts'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});
