import { describe, it, expect, vi } from 'vitest';
import { requestBriefing } from './generate-client';
import type { BriefingInput } from './types';

const input: BriefingInput = {
  raceName: 'Berlin Marathon',
  departureCountry: '日本',
  departureCity: '東京',
  sport: 'marathon',
  passportCountry: '日本',
};

const briefing = { raceName: 'Berlin Marathon', generatedAt: '2026-12-07T00:00:00Z', sections: {} };

function ndjsonResponse(...events: unknown[]) {
  return new Response(events.map((e) => JSON.stringify(e) + '\n').join(''), {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8' },
  });
}

describe('requestBriefing', () => {
  it('returns a cached briefing from a JSON response', async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({ status: 'success', id: 'abc', briefing, fromCache: true }),
    );
    const result = await requestBriefing(input, vi.fn(), fetchImpl as typeof fetch);
    expect(result).toEqual({ id: 'abc', briefing, fromCache: true });
  });

  it('throws the server message from a JSON error', async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json({ status: 'error', error: '生成回数の上限に達しました。' }, { status: 429 }),
    );
    await expect(requestBriefing(input, vi.fn(), fetchImpl as typeof fetch)).rejects.toThrow(
      '生成回数の上限に達しました。',
    );
  });

  it('streams progress, then returns the finished briefing', async () => {
    const fetchImpl = vi.fn(async () =>
      ndjsonResponse(
        { type: 'search', query: 'Berlin Marathon 2027' },
        { type: 'ping' },
        { type: 'section', key: 'visa' },
        { type: 'done', id: 'abc', briefing },
      ),
    );
    const onProgress = vi.fn();
    const result = await requestBriefing(input, onProgress, fetchImpl as typeof fetch);

    expect(result).toEqual({ id: 'abc', briefing, fromCache: false });
    expect(onProgress.mock.calls.map(([e]) => e.type)).toEqual(['search', 'section']);
  });

  it('throws the message of a streamed error event', async () => {
    const fetchImpl = vi.fn(async () =>
      ndjsonResponse({ type: 'error', status: 503, error: '生成サーバーが混雑しています。' }),
    );
    await expect(requestBriefing(input, vi.fn(), fetchImpl as typeof fetch)).rejects.toThrow(
      '生成サーバーが混雑しています。',
    );
  });

  it('fails clearly when the stream ends without a result', async () => {
    const fetchImpl = vi.fn(async () => ndjsonResponse({ type: 'search', query: 'x' }));
    await expect(requestBriefing(input, vi.fn(), fetchImpl as typeof fetch)).rejects.toThrow(
      '通信が切れました',
    );
  });

  it('never shows the browser’s own message when the connection drops', async () => {
    const offline = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(requestBriefing(input, vi.fn(), offline as typeof fetch)).rejects.toThrow('通信が切れました');

    const cut = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(JSON.stringify({ type: 'search', query: 'x' }) + '\n'));
      },
      pull(controller) {
        controller.error(new TypeError('network error'));
      },
    });
    const dropped = vi.fn(async () => new Response(cut, { headers: { 'Content-Type': 'application/x-ndjson' } }));
    await expect(requestBriefing(input, vi.fn(), dropped as typeof fetch)).rejects.toThrow('通信が切れました');
  });
});
