import { NextResponse } from 'next/server';
import { activeBackendName, checkCacheReachable } from '@/lib/cache';

export const runtime = 'nodejs'; // need node for fs in cache fallback
export const dynamic = 'force-dynamic';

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
