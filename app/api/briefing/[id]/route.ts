import { NextRequest, NextResponse } from 'next/server';
import { cacheLookupById, isValidBriefingId } from '@/lib/cache';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!isValidBriefingId(id)) {
    return NextResponse.json({ status: 'error', error: 'Invalid ID' }, { status: 400 });
  }

  const lookup = await cacheLookupById(id);
  if (lookup.status === 'unavailable') {
    return NextResponse.json(
      { status: 'error', error: 'Storage unavailable' },
      { status: 503, headers: { 'Retry-After': '300' } },
    );
  }
  if (lookup.status === 'missing') {
    return NextResponse.json({ status: 'error', error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json(
    { status: 'success', briefing: lookup.briefing },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
