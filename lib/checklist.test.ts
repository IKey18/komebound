import { describe, expect, it } from 'vitest';
import { PREP_ITEMS, PrepKind, prepKind } from './athlete-prep';
import { buildChecklist } from './checklist';
import { buildPrepTimeline } from './prep-timeline';
import type { ContextItem, RaceContext } from './race-data/context';

const KINDS: PrepKind[] = ['triathlon', 'road', 'road-ultra', 'trail', 'hyrox', 'other'];
const ids = (kind: PrepKind, record?: RaceContext, today?: string) => buildChecklist(kind, record, today).map((i) => i.id);

/** Only what the checklist reads. */
const withItems = (...items: Partial<ContextItem>[]) =>
  ({ id: 'x', items: items.map((i) => ({ label: 'x', text: '', trust: 'confirmed', ...i })) }) as unknown as RaceContext;

describe('general preparation', () => {
  it('every timeline step can be completed from the same kind’s checklist', () => {
    for (const kind of KINDS) {
      const own = new Set(ids(kind));
      const tasks = buildPrepTimeline({ kind, arrivalDays: 3 }).flatMap((s) => s.tasks ?? []);
      expect(tasks.length, kind).toBeGreaterThan(5);
      for (const id of tasks) expect(own.has(id), `${kind}: ${id}`).toBe(true);
    }
  });

  it('asks about CO2 cartridges instead of telling people to pack them', () => {
    const items = buildChecklist('triathlon').filter((i) => i.label.includes('CO2'));
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ category: 'task', label: expect.stringContaining('確認') });
    // A tick saved for the old "put it in checked baggage" item must not count for this one.
    expect(items[0].id).not.toBe('co2');
    for (const kind of KINDS) {
      if (kind !== 'triathlon') expect(buildChecklist(kind).some((i) => i.label.includes('CO2')), kind).toBe(false);
    }
  });

  it('gives each sport its own gear and no one else’s', () => {
    expect(ids('triathlon')).toEqual(expect.arrayContaining(['bike_ship', 'bike_fit', 'wetsuit', 'gear_bags', 'gear_pickup']));
    expect(ids('road')).toEqual(expect.arrayContaining(['race_shoes', 'start_block', 'baggage', 'aid_gap']));
    expect(ids('trail')).toEqual(expect.arrayContaining(['mandatory', 'headlamp', 'poles', 'drop_bag']));
    expect(ids('hyrox')).toEqual(expect.arrayContaining(['division', 'wave', 'warmup']));
    for (const id of ['bike_ship', 'mandatory', 'poles']) expect(ids('road')).not.toContain(id);
    for (const id of ['sunscreen', 'aid_gap', 'drop_bag', 'bike_ship']) expect(ids('hyrox')).not.toContain(id);
  });

  it('knows a road ultra from a trail ultra', () => {
    expect(prepKind('ultramarathon', 'road-running')).toBe('road-ultra');
    expect(prepKind('ultramarathon')).toBe('trail');
    expect(prepKind('other', 'trail-running')).toBe('trail');
    expect(prepKind('other')).toBe('other');
    for (const id of ['poles', 'mandatory', 'trail_shoes', 'pole_check']) expect(ids('road-ultra')).not.toContain(id);
  });

  it('has no item twice, and never states a general item as a rule of the race', () => {
    const all = PREP_ITEMS.map((i) => i.id);
    expect(new Set(all).size).toBe(all.length);
    for (const { label, detail } of PREP_ITEMS) expect(`${label}${detail ?? ''}`).not.toMatch(/必須|義務|失格|禁止/);
  });
});

describe('what the race itself asks for', () => {
  const kit = { key: 'kit', label: '必携装備', text: 'ライト。笛', lines: ['ライト', '笛'] };

  it('comes first, one item each, in place of the general ones', () => {
    const items = buildChecklist('trail', withItems(kit), '2026-12-23');
    expect(items.slice(0, 2)).toEqual([
      { id: 'race:kit:0', label: 'ライト', detail: '必携装備', category: 'race' },
      { id: 'race:kit:1', label: '笛', detail: '必携装備', category: 'race' },
    ]);
    for (const id of ['mandatory', 'headlamp', 'rain_jacket', 'cup']) expect(items.map((i) => i.id)).not.toContain(id);
    expect(items.map((i) => i.id)).toContain('trail_shoes');
  });

  it('takes nothing that is not confirmed, and nothing for "none"', () => {
    for (const trust of ['verify', 'conflict', 'unknown', 'none'] as const) {
      const items = buildChecklist('trail', withItems({ ...kit, trust }), '2026-12-23');
      expect(items.some((i) => i.category === 'race'), trust).toBe(false);
      expect(items.map((i) => i.id)).toContain('mandatory');
    }
  });

  it('keeps an old one, marked, under the same id', () => {
    const items = buildChecklist('trail', withItems({ ...kit, validThrough: '2027-01-01' }), '2027-02-01');
    expect(items[0]).toMatchObject({ id: 'race:kit:0', detail: expect.stringContaining('確かめ直す') });
  });

  it('does not turn a time limit or last year’s list into something to pack', () => {
    const record = { ...withItems({ key: 'cutoff', text: '7時間' }), reference: { year: 2026, items: [{ ...kit, trust: 'verify' }] } } as RaceContext;
    expect(buildChecklist('trail', record, '2026-12-23').some((i) => i.category === 'race')).toBe(false);
  });
});
