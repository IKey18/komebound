/**
 * Calendar days, kept as UTC midnights. Weekdays are always worked out here: the ones written
 * by the search and by the model were wrong often enough not to be shown.
 */

const DAY = 24 * 60 * 60 * 1000;
const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

/** A calendar day as UTC midnight, or null for anything that is not a real YYYY-MM-DD. */
export function parseDay(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

/** "2027-07-04" for a UTC midnight. */
export const isoDay = (date: Date): string => date.toISOString().slice(0, 10);

/** 7/4(日) */
export function shortDate(date: Date): string {
  return `${date.getUTCMonth() + 1}/${date.getUTCDate()}(${WEEKDAYS[date.getUTCDay()]})`;
}

/** 2027年7月4日(日) */
export function longDate(date: Date): string {
  return `${date.getUTCFullYear()}年${date.getUTCMonth() + 1}月${date.getUTCDate()}日(${WEEKDAYS[date.getUTCDay()]})`;
}

/** 2026年12月18日, for "checked on": a weekday there would only be noise. Anything else as it is. */
export function plainDate(day: string): string {
  const date = parseDay(day);
  return date ? `${date.getUTCFullYear()}年${date.getUTCMonth() + 1}月${date.getUTCDate()}日` : day;
}

/** Both dates are UTC midnights of a calendar day. */
export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY);
}

/** Today's date in Japan, the time zone of the app's users. */
export function todayInJapan(now: Date): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(now);
}

/** The earliest date that is still "today" somewhere, so nobody's today counts as past. */
export function earliestToday(now: Date): string {
  return isoDay(new Date(now.getTime() - 12 * 60 * 60 * 1000));
}

const FULL_DATE = /(\d{4})(年|-|\/)(\d{1,2})(月|-|\/)(\d{1,2})(日?)(\s*)[（(]([日月火水木金土])(?:曜日?)?[）)]/g;

/** Replaces the weekday after every full date in `text`; drops it when there is no such day. */
export function fixWeekdays(text: string): string {
  return text.replace(FULL_DATE, (_, y: string, s1: string, m: string, s2: string, d: string, s3: string, gap: string) => {
    const date = parseDay(`${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`);
    return `${y}${s1}${m}${s2}${d}${s3}${date ? `${gap}(${WEEKDAYS[date.getUTCDay()]})` : ''}`;
  });
}
