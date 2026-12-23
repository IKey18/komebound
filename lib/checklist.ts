'use client';

import { useCallback, useEffect, useState } from 'react';
import { GUIDE_CHECKS, PREP_ITEMS, PrepItem, PrepKind } from './athlete-prep';
import type { RaceContext } from './race-data/context';
import type { Day } from './race-data/schema';
import { startConditions } from './race-facts';

export interface ChecklistItem extends Pick<PrepItem, 'id' | 'label' | 'detail'> {
  /** race: asked for by this race, from its record. The others are general advice. */
  category: PrepItem['category'] | 'race';
}

/** Conditions that are things to bring or to have ready. "none" needs nothing. */
const RACE_TOPICS = ['documents', 'medical', 'licence', 'kit'] as const;

/**
 * What the race's own pages ask for, one item each. Only what was confirmed there: a condition
 * that has grown old stays, marked, because a list that quietly loses "headlamp" is worse.
 */
export function raceItems(record: RaceContext | undefined, today: Day): ChecklistItem[] {
  return startConditions(record, today).flatMap((item) => {
    const topic = RACE_TOPICS.find((key) => key === item.key);
    const original = record?.items.find((i) => i.key === item.key);
    if (!topic || original?.trust !== 'confirmed') return [];
    const old = item.trust === 'verify' ? '。確認から日が経っているため、公式で確かめ直す' : '';
    return (item.lines ?? [item.text]).map((label, i) => ({
      id: `race:${topic}:${i}`,
      label,
      detail: `${item.label}${old}`,
      category: 'race' as const,
    }));
  });
}

export function buildChecklist(kind: PrepKind, record?: RaceContext, today: Day = ''): ChecklistItem[] {
  const own = raceItems(record, today);
  const covered = (topic?: string) => topic !== undefined && own.some((item) => item.id.startsWith(`race:${topic}:`));
  return [
    ...own,
    ...PREP_ITEMS.filter((item) => (item.for?.includes(kind) ?? true) && !covered(item.replacedBy)).map(
      ({ id, label, detail, category }) => ({ id, label, category, detail: id === 'guide' ? GUIDE_CHECKS[kind] : detail }),
    ),
  ];
}

/**
 * Ticked items of one plan, kept in this browser's localStorage under `checklist_<plan id>`.
 * Nothing is sent to the server, so people who open a shared link start with their own list.
 */
export function useChecklist(briefingId: string) {
  const key = `checklist_${briefingId}`;
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      setChecked(new Set(Array.isArray(stored) ? stored.filter((id) => typeof id === 'string') : []));
    } catch {
      // Blocked storage or broken data: start with an empty list.
    }
  }, [key]);

  const setItems = useCallback(
    (ids: string[], done: boolean) => {
      const next = new Set(checked);
      for (const id of ids) {
        if (done) next.add(id);
        else next.delete(id);
      }
      setChecked(next);
      try {
        localStorage.setItem(key, JSON.stringify([...next]));
        setSaved(true);
      } catch {
        setSaved(false);
      }
    },
    [checked, key],
  );

  return { checked, setItems, saved };
}
