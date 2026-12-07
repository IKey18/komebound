import { describe, expect, it } from 'vitest';
import { buildJetLagPlan, formatClock } from './jetlag-plan';
import { jetLag } from './travel';

describe('buildJetLagPlan', () => {
  it('returns nothing when there is no meaningful time difference', () => {
    expect(buildJetLagPlan(jetLag(1, 153), 2)).toBeNull(); // Gold Coast
    expect(buildJetLagPlan(undefined, 2)).toBeNull();
  });

  it('eastward (Hawaii, 5h advance): earlier bedtimes at home, morning light on arrival', () => {
    const plan = buildJetLagPlan(jetLag(-19, -157.8), 3)!;
    expect(plan.direction).toBe('advance');
    expect(plan.preShiftHours).toBe(3);
    expect(plan.days.slice(0, 3).map((d) => d.bedtime)).toEqual(['22:00', '21:00', '20:00']);
    expect(plan.days.slice(0, 3).map((d) => d.label)).toEqual(['出発3日前', '出発2日前', '出発1日前']);
    expect(plan.days.at(-1)!.tip).toContain('午前中');
    // 5h - 3h at home - 3 days on site → adapted
    expect(plan.residualHours).toBe(0);
    expect(plan.raceStartBodyHour).toBeUndefined();
  });

  it('westward (Germany in summer, 7h delay): later bedtimes, evening light', () => {
    const plan = buildJetLagPlan(jetLag(-7, 8.7), 2)!;
    expect(plan.direction).toBe('delay');
    expect(plan.days[0].bedtime).toBe('00:00');
    expect(plan.days[2].wake).toBe('10:00');
    expect(plan.days.at(-1)!.tip).toContain('夕方');
    // 7 - 3 - 2 = 2h still ahead: a 06:00 start feels like 08:00
    expect(plan.residualHours).toBe(2);
    expect(plan.raceStartBodyHour).toBe(8);
  });

  it('eastward residual makes the start feel earlier', () => {
    // USA Central in April: 14h behind = 10h advance
    const plan = buildJetLagPlan(jetLag(-14, -95.5), 4)!;
    expect(plan.residualHours).toBe(3);
    expect(formatClock(plan.raceStartBodyHour!)).toBe('03:00');
  });

  it('formats half hours and wraps past midnight', () => {
    expect(formatClock(24.5)).toBe('00:30');
    expect(formatClock(-1)).toBe('23:00');
  });
});
