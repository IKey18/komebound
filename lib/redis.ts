import { Redis } from '@upstash/redis';

const TIMEOUT_MS = 4_000;

let client: Redis | null | undefined;

/** Upstash client when UPSTASH_REDIS_REST_URL/_TOKEN are set, otherwise null. */
export function getRedis(): Redis | null {
  if (client === undefined) {
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;
    // Without a signal a store that accepts the connection and never answers would hold every
    // request until the platform kills it. Given as a function, a timeout rejects.
    client = url && token ? new Redis({ url, token, signal: () => AbortSignal.timeout(TIMEOUT_MS) }) : null;
  }
  return client;
}
