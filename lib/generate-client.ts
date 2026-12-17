import { Briefing, BriefingInput } from './types';
import { GenerateEvent, GenerationProgress, readNdjson } from './generate-events';

export interface GenerateResult {
  id: string;
  briefing: Briefing;
  fromCache: boolean;
}

// The server finishes and stores a plan even when the connection drops (see the route), so
// asking again with the same conditions is free once it is done.
const FALLBACK_ERROR =
  '通信が切れました。電波の状況を確認して、同じ条件でもう一度お試しください。プランができあがっていれば、すぐに表示します。';

/** fetch and stream reads fail with the browser's own English message; never show that. */
const connectionLost = (): never => {
  throw new Error(FALLBACK_ERROR);
};

/**
 * Calls POST /api/generate. A cache hit (or an error) comes back as JSON; a fresh
 * generation comes back as an NDJSON stream whose progress events are passed to
 * `onProgress` until the final `done` or `error` line.
 */
export async function requestBriefing(
  input: BriefingInput,
  onProgress: (progress: GenerationProgress) => void,
  fetchImpl: typeof fetch = fetch,
): Promise<GenerateResult> {
  const res = await fetchImpl('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  }).catch(connectionLost);

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/x-ndjson')) {
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.status !== 'success') {
      throw new Error(data?.error || 'サーバーでエラーが発生しました。時間をおいてもう一度お試しください。');
    }
    return { id: data.id, briefing: data.briefing, fromCache: Boolean(data.fromCache) };
  }

  if (!res.body) throw new Error(FALLBACK_ERROR);
  const events = readNdjson<GenerateEvent>(res.body)[Symbol.asyncIterator]();
  for (;;) {
    const { value: event, done } = await events.next().catch(connectionLost);
    if (done) break;
    switch (event.type) {
      case 'search':
      case 'sources':
      case 'section':
        onProgress(event);
        break;
      case 'done':
        return { id: event.id, briefing: event.briefing, fromCache: false };
      case 'error':
        throw new Error(event.error);
    }
  }
  throw new Error(FALLBACK_ERROR);
}
