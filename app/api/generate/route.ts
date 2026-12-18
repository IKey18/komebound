import { NextRequest, NextResponse } from 'next/server';
import { generateBriefing } from '@/lib/claude';
import { describeGenerationError } from '@/lib/api-errors';
import { cacheGetById, cacheSetById, makeKey, withTravelDate } from '@/lib/cache';
import { parseBriefingInput } from '@/lib/briefing-input';
import { clientIdentifier, limitGeneration } from '@/lib/rate-limit';
import { GenerateEvent, NDJSON_CONTENT_TYPE } from '@/lib/generate-events';

// A generation with web search takes ~60 s; leave headroom for a slow, paused turn.
export const maxDuration = 300;

const HEARTBEAT_MS = 15_000;

function errorResponse(status: number, error: string, headers?: HeadersInit) {
  return NextResponse.json({ status: 'error', error }, { status, headers });
}

/**
 * Cache hits and request errors answer with plain JSON. A cache miss answers with an NDJSON
 * stream: progress events while the model searches and writes, then one `done` or `error`.
 */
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
    return NextResponse.json({ status: 'success', id, briefing: withTravelDate(cached, input), fromCache: true });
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

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const send = (event: GenerateEvent) => {
        if (!open) return;
        try {
          controller.enqueue(encoder.encode(JSON.stringify(event) + '\n'));
        } catch {
          // The client went away. Generation still finishes and is cached, so a retry
          // of the same conditions is answered instantly.
          open = false;
        }
      };
      const heartbeat = setInterval(() => send({ type: 'ping' }), HEARTBEAT_MS);

      try {
        const briefing = await generateBriefing(input, { onProgress: send });
        await cacheSetById(id, briefing);
        send({ type: 'done', id, briefing: withTravelDate(briefing, input) });
      } catch (error) {
        console.error('Generate API error:', error);
        const { status, message } = describeGenerationError(error);
        send({ type: 'error', status, error: message });
      } finally {
        clearInterval(heartbeat);
        if (open) controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': NDJSON_CONTENT_TYPE,
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
