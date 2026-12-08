import { describe, it, expect, beforeEach } from 'vitest';
import { HISTORY_KEY, HISTORY_LIMIT, readHistory, readSavedPlan, rememberPlan } from './plan-store';
import type { Briefing } from './types';

class MemoryStore {
  data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

const plan = (raceName: string) => ({ raceName, input: { sport: 'marathon' } }) as unknown as Briefing;
const id = (n: number) => n.toString(16).padStart(16, '0');

describe('plan-store', () => {
  let store: MemoryStore;
  beforeEach(() => {
    store = new MemoryStore();
  });

  it('keeps a full copy that opens without the server', () => {
    rememberPlan(store, id(1), plan('Berlin'));
    expect(readSavedPlan(store, id(1))?.raceName).toBe('Berlin');
    expect(readHistory(store).map((h) => h.raceName)).toEqual(['Berlin']);
  });

  it('moves a reopened plan to the front without duplicating it', () => {
    rememberPlan(store, id(1), plan('Berlin'));
    rememberPlan(store, id(2), plan('Tokyo'));
    rememberPlan(store, id(1), plan('Berlin'));
    expect(readHistory(store).map((h) => h.id)).toEqual([id(1), id(2)]);
  });

  it(`keeps ${HISTORY_LIMIT} plans and deletes the copies that fall off`, () => {
    for (let n = 1; n <= HISTORY_LIMIT + 2; n++) rememberPlan(store, id(n), plan(`Race ${n}`));
    expect(readHistory(store)).toHaveLength(HISTORY_LIMIT);
    expect(readSavedPlan(store, id(1))).toBeNull();
    expect(readSavedPlan(store, id(2))).toBeNull();
    expect(readSavedPlan(store, id(3))?.raceName).toBe('Race 3');
  });

  it('reads a history written before copies were kept (ids only)', () => {
    store.setItem(HISTORY_KEY, JSON.stringify([{ id: id(9), raceName: 'Old', sport: 'other', viewedAt: '' }]));
    expect(readHistory(store)).toHaveLength(1);
    expect(readSavedPlan(store, id(9))).toBeNull();
  });

  it('treats corrupted storage as empty', () => {
    store.setItem(HISTORY_KEY, '{not json');
    store.setItem(`komebound_plan_${id(1)}`, '{not json');
    expect(readHistory(store)).toEqual([]);
    expect(readSavedPlan(store, id(1))).toBeNull();
  });

  it('never throws when the quota is exceeded', () => {
    store.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    expect(() => rememberPlan(store, id(1), plan('Berlin'))).not.toThrow();
  });
});
