import { NextResponse } from 'next/server';
import { activeBackendName, checkCacheReachable } from '@/lib/cache';

export const runtime = 'nodejs'; // need node for fs in cache fallback
export const dynamic = 'force-dynamic';

/**
 * Also called once a day by Vercel Cron (vercel.json, 03:00 JST), so the Redis database sees
 * regular traffic even when nobody generates a plan, and an outage shows up in the logs as
 * `cache ping failed` within a day.
 */
export async function GET() {
  const cacheReachable = await checkCacheReachable();
  return NextResponse.json({
    status: 'ok',
    service: 'komebound',
    timestamp: new Date().toISOString(),
    region: process.env.VERCEL_REGION ?? 'local',
    cache: activeBackendName(),
    cacheReachable,
  });
}
