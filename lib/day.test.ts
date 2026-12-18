import { describe, expect, it } from 'vitest';
import { daysBetween, earliestToday, fixWeekdays, longDate, parseDay, shortDate, todayInJapan } from './day';

describe('calendar days', () => {
  it('accepts only real ones', () => {
    expect(parseDay('2027-07-04')).not.toBeNull();
    expect(parseDay('2028-02-29')).not.toBeNull();
    for (const bad of ['2027-02-30', '2027-02-29', '2027年7月4日', '2027-7-4', '', undefined]) {
      expect(parseDay(bad), `${bad}`).toBeNull();
    }
  });

  it('works out the weekday', () => {
    expect(shortDate(parseDay('2027-07-04')!)).toBe('7/4(日)');
    expect(longDate(parseDay('2027-05-09')!)).toBe('2027年5月9日(日)');
    expect(daysBetween(parseDay('2026-12-18')!, parseDay('2027-05-09')!)).toBe(142);
  });

  it('knows today in Japan, and the earliest today anywhere', () => {
    const now = new Date('2026-12-17T16:00:00Z');
    expect(todayInJapan(now)).toBe('2026-12-18');
    expect(earliestToday(now)).toBe('2026-12-17');
    expect(earliestToday(new Date('2026-12-18T11:59:00Z'))).toBe('2026-12-17');
  });

  it('corrects weekdays only where the year is known', () => {
    expect(fixWeekdays('2027年5月9日（土）、2027/5/9 (土)')).toBe('2027年5月9日(日)、2027/5/9 (日)');
    expect(fixWeekdays('5月9日(土)、2027年5月')).toBe('5月9日(土)、2027年5月');
  });
});
