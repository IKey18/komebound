import { Ratelimit } from '@upstash/ratelimit';
import { getRedis } from './redis';

/** Uncached generations per client IP. Cache hits cost nothing and are not limited. */
const GENERATIONS_PER_WINDOW = 5;
const WINDOW = '1 h';

let limiter: Ratelimit | null | undefined;

function getLimiter(): Ratelimit | null {
  if (limiter === undefined) {
    const redis = getRedis();
    limiter = redis
      ? new Ratelimit({
          redis,
          limiter: Ratelimit.slidingWindow(GENERATIONS_PER_WINDOW, WINDOW),
          prefix: 'komebound:ratelimit:generate',
        })
      : null;
  }
  return limiter;
}

export type LimitResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

/**
 * Without Redis (local dev) there is nothing to count against, so requests pass. If Redis is
 * unreachable we also let the request through: the Anthropic spend limit is the backstop.
 */
export async function limitGeneration(identifier: string): Promise<LimitResult> {
  const rl = getLimiter();
  if (!rl) return { allowed: true };
  try {
    const { success, reset } = await rl.limit(identifier);
    if (success) return { allowed: true };
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((reset - Date.now()) / 1000)) };
  } catch (error) {
    console.error('Rate limiter unavailable:', error);
    return { allowed: true };
  }
}

/** Vercel sets x-forwarded-for itself, so its first entry is the client address. */
export function clientIdentifier(headers: Headers): string {
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip')?.trim() ||
    'anonymous'
  );
}
