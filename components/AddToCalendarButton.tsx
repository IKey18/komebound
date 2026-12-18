'use client';

import { isoDay } from '@/lib/day';
import { addDays } from '@/lib/prep-timeline';
import Icon from './ui/Icon';
import { link } from './ui/styles';

interface Props {
  raceName: string;
  raceDay: Date;
  /** The same link the page shows as the race's site. */
  siteUrl?: string;
}

function buildIcs({ raceName, raceDay, siteUrl }: Props): string {
  const date = isoDay(raceDay).replace(/-/g, '');
  const planUrl = window.location.href;

  // VEVENT all-day
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//KomeBound//Race Plan//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${date}-${raceName.replace(/[^\w]/g, '')}@komebound`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
    `DTSTART;VALUE=DATE:${date}`,
    `DTEND;VALUE=DATE:${isoDay(addDays(raceDay, 1)).replace(/-/g, '')}`,
    `SUMMARY:🏁 ${raceName}`,
    `DESCRIPTION:Race day! KomeBound plan: ${planUrl}`,
    `URL:${siteUrl ?? planUrl}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export default function AddToCalendarButton(props: Props) {
  const handleClick = () => {
    const blob = new Blob([buildIcs(props)], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${props.raceName.replace(/[^\w]/g, '_')}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <button
      onClick={handleClick}
      type="button"
      className={`${link} inline-flex min-h-[40px] items-center gap-1.5 text-sm`}
      title="カレンダー用のファイル（.ics）をダウンロード"
    >
      <Icon name="calendar" size={16} />
      カレンダーに追加
    </button>
  );
}
