import { Ratelimit } from '@upstash/ratelimit';
import { getRedis } from './redis';

let limiter: Ratelimit | null | undefined;

function getLimiter(perHour: number): Ratelimit | null {
  if (limiter === undefined) {
    const redis = getRedis();
    limiter = redis
      ? new Ratelimit({
          redis,
          limiter: Ratelimit.slidingWindow(perHour, '1 h'),
          prefix: 'komebound:ratelimit:generate',
          // By default the library lets a request through when Redis takes over 5 s. Our client
          // has its own timeout, which rejects.
          timeout: 0,
        })
      : null;
  }
  return limiter;
}

export type LimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

/**
 * Uncached generations per client IP and hour. Cache hits cost nothing and are not limited.
 * Without Redis (local dev) requests pass. Rejects when Redis cannot be reached: the caller
 * must not generate then.
 */
export async function limitGeneration(identifier: string, perHour: number): Promise<LimitResult> {
  const rl = getLimiter(perHour);
  if (!rl) return { allowed: true };
  const { success, reset } = await rl.limit(identifier);
  if (success) return { allowed: true };
  return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) };
}

/** Vercel sets x-forwarded-for itself, so its first entry is the client address. */
export function clientIdentifier(headers: Headers): string {
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip')?.trim() ||
    'anonymous'
  );
}
