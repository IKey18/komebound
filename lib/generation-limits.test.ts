import { readFileSync } from 'fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { generationLimits, LIMIT_SETTINGS } from './generation-limits';
import { maxDuration } from '../app/api/generate/route';

describe('generation limits', () => {
  afterEach(() => vi.restoreAllMocks());

  it('has safe values when nothing is set', () => {
    expect(generationLimits({})).toEqual({
      perDay: 30,
      perMonth: 300,
      concurrent: 3,
      perAddressPerHour: 5,
      timeoutSeconds: 240,
    });
  });

  it('follows the environment, and 0 stops new plans', () => {
    expect(generationLimits({ GENERATION_DAILY_LIMIT: '0', GENERATION_MAX_CONCURRENT: ' 8 ' })).toMatchObject({
      perDay: 0,
      concurrent: 8,
    });
  });

  it.each(['-1', '1.5', 'unlimited', 'Infinity', '1e9'])('never lets "%s" switch a limit off', (value) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(generationLimits({ GENERATION_DAILY_LIMIT: value }).perDay).toBe(30);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('GENERATION_DAILY_LIMIT'));
  });

  it('ends a generation before the platform does', () => {
    expect(LIMIT_SETTINGS.timeoutSeconds.max).toBeLessThan(maxDuration);
  });

  it.each(['.env.example', 'docs/COST_CONTROL.md'])('is described in %s', (file) => {
    const text = readFileSync(file, 'utf8');
    for (const { env, fallback } of Object.values(LIMIT_SETTINGS)) {
      expect(text).toMatch(new RegExp(`${env}[^\\n]*\\b${fallback}\\b`));
    }
  });
});
