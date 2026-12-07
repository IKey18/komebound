import { NextRequest, NextResponse } from 'next/server';
import { cacheGetById, isValidBriefingId } from '@/lib/cache';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!isValidBriefingId(id)) {
    return NextResponse.json({ status: 'error', error: 'Invalid ID' }, { status: 400 });
  }

  const briefing = await cacheGetById(id);
  if (!briefing) {
    return NextResponse.json({ status: 'error', error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json({ status: 'success', briefing });
}
