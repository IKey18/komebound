import type { Briefing, HistoryEntry } from './types';

/**
 * The browser keeps the last few plans it opened, whole, in localStorage. "Recent plans"
 * then opens from this device without asking the server, so they keep working while the
 * shared store is down (and after it drops them at the end of their TTL).
 */
export const HISTORY_KEY = 'komebound_history';
export const HISTORY_LIMIT = 5;
const planKey = (id: string) => `komebound_plan_${id}`;

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function readHistory(store: KeyValueStore): HistoryEntry[] {
  try {
    const parsed: unknown = JSON.parse(store.getItem(HISTORY_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function readSavedPlan(store: KeyValueStore, id: string): Briefing | null {
  try {
    const raw = store.getItem(planKey(id));
    return raw ? (JSON.parse(raw) as Briefing) : null;
  } catch {
    return null; // storage blocked or corrupted: fall back to the server copy
  }
}

/** Puts the plan first in the history and keeps its full copy; drops copies that fall off. */
export function rememberPlan(
  store: KeyValueStore,
  id: string,
  briefing: Briefing,
  now = new Date(),
): void {
  try {
    const entry: HistoryEntry = {
      id,
      raceName: briefing.raceName,
      sport: briefing.input?.sport ?? 'other',
      viewedAt: now.toISOString(),
    };
    const previous = readHistory(store);
    const updated = [entry, ...previous.filter((h) => h.id !== id)].slice(0, HISTORY_LIMIT);
    store.setItem(HISTORY_KEY, JSON.stringify(updated));

    const kept = new Set(updated.map((h) => h.id));
    for (const old of previous) if (!kept.has(old.id)) store.removeItem(planKey(old.id));
    store.setItem(planKey(id), JSON.stringify(briefing));
  } catch {
    // Quota exceeded or storage blocked: the history is a convenience, never an error.
  }
}
