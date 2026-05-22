import { NextRequest, NextResponse } from 'next/server';
import { generateBriefing } from '@/lib/claude';
import { cacheGet, cacheSet } from '@/lib/cache';
import { BriefingInput, Sport } from '@/lib/types';

const VALID_SPORTS: Sport[] = ['triathlon', 'marathon', 'hyrox', 'ultramarathon', 'other'];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { raceName, departureCountry, departureCity, sport, passportCountry, travelDate } = body;

    if (!raceName || !departureCountry || !departureCity || !sport || !passportCountry) {
      return NextResponse.json({ status: 'error', error: '必須項目が不足しています' }, { status: 400 });
    }
    if (!VALID_SPORTS.includes(sport)) {
      return NextResponse.json({ status: 'error', error: '無効な競技種目です' }, { status: 400 });
    }

    const input: BriefingInput = {
      raceName: String(raceName),
      departureCountry: String(departureCountry),
      departureCity: String(departureCity),
      sport: sport as Sport,
      passportCountry: String(passportCountry),
      travelDate: travelDate ? String(travelDate) : undefined,
    };

    // キャッシュヒット → APIコールなし
    const cached = await cacheGet(input);
    if (cached) {
      const { makeKey } = await import('@/lib/cache');
      const id = makeKey(input);
      return NextResponse.json({ status: 'success', id, briefing: cached, fromCache: true });
    }

    // 生成 → キャッシュ保存
    const briefing = await generateBriefing(input);
    const id = await cacheSet(input, briefing);

    return NextResponse.json({ status: 'success', id, briefing, fromCache: false });
  } catch (error: unknown) {
    console.error('Generate API error:', error);

    // Detect Anthropic API outage / rate limit and tell the user honestly
    const status = (error as { status?: number })?.status;
    if (status === 529 || status === 503) {
      return NextResponse.json(
        {
          status: 'error',
          error: 'Claude APIが現在混雑しています。1〜2分待ってからもう一度お試しください。',
          retryable: true,
        },
        { status: 503 }
      );
    }
    if (status === 429) {
      return NextResponse.json(
        {
          status: 'error',
          error: 'リクエスト制限に達しました。しばらく待ってからお試しください。',
          retryable: true,
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        status: 'error',
        error: '生成中にエラーが発生しました。時間をおいて再度お試しください。',
        retryable: true,
      },
      { status: 500 }
    );
  }
}
