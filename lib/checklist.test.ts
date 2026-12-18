import { describe, expect, it } from 'vitest';
import { checklistFor } from './checklist';
import { buildPrepTimeline } from './prep-timeline';
import { SPORTS } from './types';

describe('checklist and timeline', () => {
  it('every timeline step can be completed from the same sport’s checklist', () => {
    for (const sport of SPORTS) {
      const ids = new Set(checklistFor(sport).map((i) => i.id));
      const tasks = buildPrepTimeline({ sport, arrivalDays: 3 }).flatMap((s) => s.tasks ?? []);
      expect(tasks.length, sport).toBeGreaterThan(5);
      for (const id of tasks) expect(ids.has(id), `${sport}: ${id}`).toBe(true);
    }
  });

  it('asks about CO2 cartridges instead of telling people to pack them', () => {
    const items = checklistFor('triathlon').filter((i) => i.label.includes('CO2'));
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ category: 'task', label: expect.stringContaining('確認') });
    // A tick saved for the old "put it in checked baggage" item must not count for this one.
    expect(items[0].id).not.toBe('co2');
    for (const sport of SPORTS) {
      if (sport !== 'triathlon') expect(checklistFor(sport).some((i) => i.label.includes('CO2')), sport).toBe(false);
    }
  });
});
