import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { generateBriefing, GenerationError } from '@/lib/claude';
import { cacheGetById, cacheSetById, makeKey } from '@/lib/cache';
import { parseBriefingInput } from '@/lib/briefing-input';
import { clientIdentifier, limitGeneration } from '@/lib/rate-limit';

function errorResponse(status: number, error: string, headers?: HeadersInit) {
  return NextResponse.json({ status: 'error', error }, { status, headers });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return errorResponse(400, 'リクエスト形式が不正です');
  }

  const parsed = parseBriefingInput(body);
  if (!parsed.ok) return errorResponse(400, parsed.error);
  const { input } = parsed;

  const id = makeKey(input);
  const cached = await cacheGetById(id);
  if (cached) {
    return NextResponse.json({ status: 'success', id, briefing: cached, fromCache: true });
  }

  // Only uncached generations spend API credits, so only they count against the limit.
  const limit = await limitGeneration(clientIdentifier(req.headers));
  if (!limit.allowed) {
    return errorResponse(
      429,
      `生成回数の上限に達しました。約${Math.ceil(limit.retryAfterSeconds / 60)}分後にお試しください。`,
      { 'Retry-After': String(limit.retryAfterSeconds) },
    );
  }

  try {
    const briefing = await generateBriefing(input);
    await cacheSetById(id, briefing);
    return NextResponse.json({ status: 'success', id, briefing, fromCache: false });
  } catch (error) {
    console.error('Generate API error:', error);

    if (error instanceof GenerationError) {
      return error.code === 'refusal'
        ? errorResponse(422, '入力内容では遠征プランを作成できませんでした。レース名を見直してください。')
        : errorResponse(502, '遠征プランの生成に失敗しました。もう一度お試しください。');
    }
    if (error instanceof Anthropic.RateLimitError) {
      return errorResponse(429, 'リクエストが集中しています。しばらく待ってからお試しください。');
    }
    if (error instanceof Anthropic.APIError && (error.status === 529 || error.status === 503)) {
      return errorResponse(503, '生成サーバーが混雑しています。1〜2分待ってからお試しください。');
    }
    return errorResponse(500, '生成中にエラーが発生しました。時間をおいて再度お試しください。');
  }
}
