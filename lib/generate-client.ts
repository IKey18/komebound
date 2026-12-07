import { Briefing, BriefingInput } from './types';
import { GenerateEvent, GenerationProgress, readNdjson } from './generate-events';

export interface GenerateResult {
  id: string;
  briefing: Briefing;
  fromCache: boolean;
}

const FALLBACK_ERROR = '通信が途中で切れました。もう一度お試しください。';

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
  });

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/x-ndjson')) {
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.status !== 'success') {
      throw new Error(data?.error || 'エラーが発生しました');
    }
    return { id: data.id, briefing: data.briefing, fromCache: Boolean(data.fromCache) };
  }

  if (!res.body) throw new Error(FALLBACK_ERROR);
  for await (const event of readNdjson<GenerateEvent>(res.body)) {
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
