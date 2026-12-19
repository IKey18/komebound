/**
 * Limits on paid generations. Every value can be changed with an environment variable, without
 * a code change; the fallbacks apply when a variable is missing or is not a whole number in
 * range. What each one means for the bill: docs/COST_CONTROL.md.
 */

export interface GenerationLimits {
  /** New plans per day for the whole app, days in Japan time. 0 stops new plans. */
  perDay: number;
  /** New plans per calendar month for the whole app. 0 stops new plans. */
  perMonth: number;
  /** New plans being made at the same moment. */
  concurrent: number;
  /** New plans per IP address per hour. */
  perAddressPerHour: number;
  /** A generation still running after this long is cut off. */
  timeoutSeconds: number;
}

interface Setting {
  env: string;
  fallback: number;
  min: number;
  max: number;
}

export const LIMIT_SETTINGS: Record<keyof GenerationLimits, Setting> = {
  perDay: { env: 'GENERATION_DAILY_LIMIT', fallback: 30, min: 0, max: 10_000 },
  perMonth: { env: 'GENERATION_MONTHLY_LIMIT', fallback: 300, min: 0, max: 100_000 },
  concurrent: { env: 'GENERATION_MAX_CONCURRENT', fallback: 3, min: 1, max: 100 },
  perAddressPerHour: { env: 'GENERATION_PER_IP_HOURLY_LIMIT', fallback: 5, min: 1, max: 1_000 },
  // Below the 300 s the route may run (maxDuration), so the app ends it and not the platform.
  timeoutSeconds: { env: 'GENERATION_TIMEOUT_SECONDS', fallback: 240, min: 30, max: 280 },
};

type Env = Record<string, string | undefined>;

function read({ env, fallback, min, max }: Setting, values: Env): number {
  const raw = values[env]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (Number.isInteger(value) && value >= min && value <= max) return value;
  // A typo must not switch a limit off.
  console.error(`${env}="${raw}" is not a whole number from ${min} to ${max}; using ${fallback}`);
  return fallback;
}

export function generationLimits(env: Env = process.env): GenerationLimits {
  return {
    perDay: read(LIMIT_SETTINGS.perDay, env),
    perMonth: read(LIMIT_SETTINGS.perMonth, env),
    concurrent: read(LIMIT_SETTINGS.concurrent, env),
    perAddressPerHour: read(LIMIT_SETTINGS.perAddressPerHour, env),
    timeoutSeconds: read(LIMIT_SETTINGS.timeoutSeconds, env),
  };
}
