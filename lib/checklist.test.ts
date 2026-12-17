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
});
