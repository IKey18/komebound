import { NextRequest, NextResponse } from 'next/server';
import { cacheGetById } from '@/lib/cache';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;

  if (!id || !/^[0-9a-f]{16}$/.test(id)) {
    return NextResponse.json({ status: 'error', error: 'Invalid ID' }, { status: 400 });
  }

  const briefing = await cacheGetById(id);
  if (!briefing) {
    return NextResponse.json({ status: 'error', error: 'Not found' }, { status: 404 });
  }

  return NextResponse.json({ status: 'success', briefing });
}
