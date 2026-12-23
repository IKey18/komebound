import { describe, expect, it } from 'vitest';
import { Cell, compareRaces, loadSide, resolveSide, similarRaces } from './race-compare';
import { ACTIVE_RACES, Race, RACES } from './races';

const TODAY = '2026-12-23';
const race = (slug: string) => RACES.find((r) => r.slug === slug)!;
const compare = async (a: string, b: string, today = TODAY) =>
  compareRaces([await loadSide(race(a), today), await loadSide(race(b), today)], today);
const row = (groups: Awaited<ReturnType<typeof compare>>, key: string) =>
  groups.flatMap((g) => g.rows).find((r) => r.key === key);
const textOf = (cell: Cell) => (cell.kind === 'text' ? cell.text : cell.kind === 'item' ? cell.item.text : cell.kind);

describe('which races are compared', () => {
  it('takes a slug or a name, in Japanese too', () => {
    for (const asked of ['berlin-marathon', 'Berlin Marathon', race('berlin-marathon').nameJa]) {
      expect(resolveSide(asked), asked).toEqual({ race: race('berlin-marathon') });
    }
  });

  it('says why a race cannot be compared, and nothing when none was asked for', () => {
    expect(resolveSide(undefined)).toBeUndefined();
    expect(resolveSide('  ')).toBeUndefined();
    expect(resolveSide('Nowhere Run')).toMatchObject({ problem: expect.stringContaining('見つかりません') });
    // Another event under the name of a listed one is not that race.
    expect(resolveSide('Berlin Marathon Inline Skating')).toHaveProperty('problem');
    const ended = RACES.find((r) => r.ended)!;
    expect(resolveSide(ended.slug)).toMatchObject({ problem: expect.stringContaining('開催を終了') });
  });

  it('suggests other races of the same sport, the same distance first', () => {
    const similar = similarRaces(race('ironman-texas'), 6);
    expect(similar).toHaveLength(6);
    expect(similar.every((r) => r.sport === 'triathlon' && r.distance === race('ironman-texas').distance)).toBe(true);
    expect(similar).not.toContain(race('ironman-texas'));
  });
});

describe('the comparison', () => {
  it('gives every row a cell for both races, and names what is known for neither', async () => {
    const groups = await compare('ironman-texas', 'ironman-cozumel');
    for (const group of groups) {
      for (const { key, label, cells } of group.rows) {
        expect(cells, key).toHaveLength(2);
        expect(cells.some((c) => c.kind === 'text' || c.kind === 'item'), key).toBe(true);
        expect(group.unchecked).not.toContain(label);
      }
    }
    expect(row(groups, 'place')!.cells.map(textOf)).toEqual(['アメリカ・テキサス州ザ・ウッドランズ', 'メキシコ・コスメル']);
  });

  it('keeps "does not apply" apart from "not checked"', async () => {
    const groups = await compare('berlin-marathon', 'ironman-texas');
    expect(row(groups, 'waterTemp')!.cells.map((c) => c.kind)).toEqual(['na', 'item']);
    const home = await compare('ironman-south-hokkaido', 'berlin-marathon');
    expect(row(home, 'entry')!.cells.map((c) => c.kind)).toEqual(['na', 'text']);
    expect(textOf(row(home, 'flight')!.cells[0])).toBe('国内開催');
  });

  it('never calls an old fact confirmed', async () => {
    const groups = await compare('berlin-marathon', 'chicago-marathon', '2027-08-20');
    const items = groups.flatMap((g) => g.rows).flatMap((r) => r.cells).flatMap((c) => (c.kind === 'item' ? [c.item] : []));
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      if (item.trust === 'confirmed') expect(item.validThrough! >= '2027-08-20', item.key).toBe(true);
    }
  });

  it('works for every listed race', async () => {
    const other = await loadSide(race('berlin-marathon'), TODAY);
    const sides = await Promise.all(ACTIVE_RACES.map((r: Race) => loadSide(r, TODAY)));
    for (const side of sides) {
      const cells = compareRaces([side, other], TODAY).flatMap((g) => g.rows).map((r) => r.cells[0]);
      // Nothing half-written reaches the page.
      expect(cells.map(textOf).join(' '), side.race.slug).not.toMatch(/undefined|NaN|\[object/);
    }
  });
});
