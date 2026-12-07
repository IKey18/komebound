import { describe, it, expect } from 'vitest';
import {
  applyProgress,
  EMPTY_PROGRESS,
  progressRatio,
  readNdjson,
  SectionTracker,
} from './generate-events';

function streamOf(...chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

async function collect<T>(gen: AsyncGenerator<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const value of gen) out.push(value);
  return out;
}

describe('SectionTracker', () => {
  it('reports each section once, in the order it appears', () => {
    const tracker = new SectionTracker();
    expect(tracker.feed('{"raceMeta": {}, "sections": {"visa": {"content": "a"}, ')).toEqual(['visa']);
    expect(tracker.feed('"flight": {"content": "b"}, "food": {')).toEqual(['flight', 'food']);
    expect(tracker.feed('"visa": {')).toEqual([]);
  });

  it('finds a key split across two deltas', () => {
    const tracker = new SectionTracker();
    expect(tracker.feed('{"sections": {"accommo')).toEqual([]);
    expect(tracker.feed('dation"  :  {"content": ""}')).toEqual(['accommodation']);
  });

  it('ignores section names that are not JSON object keys', () => {
    const tracker = new SectionTracker();
    expect(tracker.feed('visa について調べます。"weather" は晴れ')).toEqual([]);
  });
});

describe('applyProgress', () => {
  it('accumulates searches, sources and sections without duplicates', () => {
    let state = EMPTY_PROGRESS;
    state = applyProgress(state, { type: 'search', query: 'a' });
    state = applyProgress(state, { type: 'search', query: 'a' });
    state = applyProgress(state, { type: 'sources', count: 5 });
    state = applyProgress(state, { type: 'sources', count: 3 });
    state = applyProgress(state, { type: 'section', key: 'visa' });
    state = applyProgress(state, { type: 'section', key: 'visa' });
    expect(state).toEqual({ searches: ['a'], sources: 5, sections: ['visa'] });
    expect(EMPTY_PROGRESS).toEqual({ searches: [], sources: 0, sections: [] });
  });
});

describe('progressRatio', () => {
  it('stays inside the research share until writing starts', () => {
    expect(progressRatio(EMPTY_PROGRESS, 0)).toBeCloseTo(0.06);
    expect(progressRatio({ ...EMPTY_PROGRESS, searches: ['a', 'b'] }, 0)).toBeCloseTo(0.14);
    // After the searches, time keeps it moving toward the research cap.
    const fiveSearches = { ...EMPTY_PROGRESS, searches: ['a', 'b', 'c', 'd', 'e'] };
    expect(progressRatio(fiveSearches, 45)).toBeGreaterThan(progressRatio(fiveSearches, 20));
    expect(progressRatio(EMPTY_PROGRESS, 600)).toBeCloseTo(0.38);
  });

  it('moves with sections and never reaches 100 % before done', () => {
    const first = progressRatio({ ...EMPTY_PROGRESS, sections: ['visa'] }, 0);
    const all = progressRatio(
      {
        ...EMPTY_PROGRESS,
        sections: ['visa', 'flight', 'accommodation', 'food', 'weather', 'equipment', 'currency', 'safety', 'apps'],
      },
      0,
    );
    expect(first).toBeGreaterThan(0.38);
    expect(all).toBeGreaterThan(first);
    expect(all).toBeLessThan(1);
  });
});

describe('readNdjson', () => {
  it('parses lines split across chunks and skips blank or broken lines', async () => {
    const values = await collect(
      readNdjson(streamOf('{"type":"pi', 'ng"}\n\nnot json\n{"type":"done"', ',"id":"x"}')),
    );
    expect(values).toEqual([{ type: 'ping' }, { type: 'done', id: 'x' }]);
  });

  it('decodes multibyte characters split across chunks', async () => {
    const bytes = new TextEncoder().encode('{"query":"東京"}\n');
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, 11));
        controller.enqueue(bytes.slice(11));
        controller.close();
      },
    });
    expect(await collect(readNdjson(stream))).toEqual([{ query: '東京' }]);
  });
});
