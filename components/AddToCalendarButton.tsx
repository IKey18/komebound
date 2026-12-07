'use client';

import { Briefing } from '@/lib/types';
import { safeHttpUrl } from '@/lib/safe-url';

interface Props {
  briefing: Briefing;
}

function buildIcs(briefing: Briefing): string {
  const meta = briefing.raceMeta;
  if (!meta?.raceDate) return '';

  const date = meta.raceDate.replace(/-/g, ''); // YYYYMMDD
  if (!/^\d{8}$/.test(date)) return '';

  const dtNext = (() => {
    const y = parseInt(date.slice(0, 4), 10);
    const m = parseInt(date.slice(4, 6), 10);
    const d = parseInt(date.slice(6, 8), 10);
    const next = new Date(Date.UTC(y, m - 1, d + 1));
    return next
      .toISOString()
      .slice(0, 10)
      .replace(/-/g, '');
  })();

  const uid = `${date}-${briefing.raceName.replace(/[^\w]/g, '')}@komebound`;
  const summary = briefing.raceName;
  const description = `Race day! KomeBound plan: ${typeof window !== 'undefined' ? window.location.href : ''}`;
  const url = safeHttpUrl(meta.raceWebsite) || (typeof window !== 'undefined' ? window.location.href : '');

  // VEVENT all-day
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KomeBound//Race Plan//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART;VALUE=DATE:${date}`,
    `DTEND;VALUE=DATE:${dtNext}`,
    `SUMMARY:🏁 ${summary}`,
    `DESCRIPTION:${description}`,
    `URL:${url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export default function AddToCalendarButton({ briefing }: Props) {
  if (!briefing.raceMeta?.raceDate) return null;

  const handleClick = () => {
    const ics = buildIcs(briefing);
    if (!ics) return;
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${briefing.raceName.replace(/[^\w]/g, '_')}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <button
      onClick={handleClick}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-700 bg-zinc-900/70 backdrop-blur text-sm text-zinc-300 hover:border-lime-400/60 hover:text-white transition-all"
      aria-label="カレンダーに追加（.ics ダウンロード）"
    >
      <span>📅</span>
      <span className="font-semibold">カレンダー追加</span>
    </button>
  );
}
