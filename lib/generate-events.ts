import { Briefing, SECTION_KEYS, SectionKey } from './types';

/**
 * Progress the generator reports while the model works. These come from real stream
 * events — the web searches the model actually runs and the sections it actually writes —
 * not from a timer.
 */
export type GenerationProgress =
  | { type: 'search'; query: string }
  | { type: 'sources'; count: number }
  | { type: 'section'; key: SectionKey };

/** One line of the NDJSON stream that POST /api/generate returns on a cache miss. */
export type GenerateEvent =
  | GenerationProgress
  | { type: 'ping' }
  | { type: 'done'; id: string; briefing: Briefing }
  | { type: 'error'; status: number; error: string };

export const NDJSON_CONTENT_TYPE = 'application/x-ndjson; charset=utf-8';

const SECTION_PATTERNS = SECTION_KEYS.map(
  (key) => [key, new RegExp(`"${key}"\\s*:\\s*\\{`)] as const,
);

/**
 * Watches the model's JSON output as it streams and reports each section the moment the
 * model starts writing it. Only the unread tail (plus a small overlap, so a key split
 * across two deltas is still found) is scanned on each call.
 */
export class SectionTracker {
  private text = '';
  private scannedUpTo = 0;
  private readonly seen = new Set<SectionKey>();

  feed(delta: string): SectionKey[] {
    this.text += delta;
    const from = Math.max(0, this.scannedUpTo - 32);
    const window = this.text.slice(from);
    this.scannedUpTo = this.text.length;

    const found: { key: SectionKey; at: number }[] = [];
    for (const [key, pattern] of SECTION_PATTERNS) {
      if (this.seen.has(key)) continue;
      const match = pattern.exec(window);
      if (match) found.push({ key, at: match.index });
    }
    found.sort((a, b) => a.at - b.at);
    for (const { key } of found) this.seen.add(key);
    return found.map(({ key }) => key);
  }
}

/** What the progress screen knows so far. */
export interface LiveProgress {
  searches: string[];
  sources: number;
  /** Sections in the order the model started them; the last one is being written. */
  sections: SectionKey[];
}

export const EMPTY_PROGRESS: LiveProgress = { searches: [], sources: 0, sections: [] };

export function applyProgress(state: LiveProgress, event: GenerationProgress): LiveProgress {
  switch (event.type) {
    case 'search':
      return state.searches.includes(event.query)
        ? state
        : { ...state, searches: [...state.searches, event.query] };
    case 'sources':
      return { ...state, sources: Math.max(state.sources, event.count) };
    case 'section':
      return state.sections.includes(event.key)
        ? state
        : { ...state, sections: [...state.sections, event.key] };
  }
}

const RESEARCH_SHARE = 0.38;
// Measured: searches finish in ~20 s, then the model organizes its notes for another
// ~20–30 s before the first section appears.
const RESEARCH_EXPECTED_SECONDS = 50;

/**
 * 0–1 progress for the bar. Research fills the first ~40 %: each real search moves it,
 * and elapsed time keeps it creeping through the quiet stretch after the last search so it
 * never looks frozen. Writing fills the rest, one ninth per section actually started. It
 * never reaches 1 until `done`.
 */
export function progressRatio(state: LiveProgress, elapsedSeconds: number): number {
  if (state.sections.length > 0) {
    const finished = state.sections.length - 1;
    return 0.4 + (0.55 * (finished + 0.5)) / SECTION_KEYS.length;
  }
  const bySearch = 0.06 + state.searches.length * 0.04;
  const byTime = Math.min(elapsedSeconds / RESEARCH_EXPECTED_SECONDS, 1) * RESEARCH_SHARE;
  return Math.min(Math.max(bySearch, byTime), RESEARCH_SHARE);
}

/** Splits a byte stream into parsed NDJSON values; malformed lines are skipped. */
export async function* readNdjson<T>(body: ReadableStream<Uint8Array>): AsyncGenerator<T> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const parse = (line: string): T | undefined => {
    if (!line.trim()) return undefined;
    try {
      return JSON.parse(line) as T;
    } catch {
      return undefined;
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let newline: number;
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const event = parse(buffer.slice(0, newline));
        buffer = buffer.slice(newline + 1);
        if (event !== undefined) yield event;
      }
    }
    const last = parse(buffer + decoder.decode());
    if (last !== undefined) yield last;
  } finally {
    reader.releaseLock();
  }
}
