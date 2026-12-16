'use client';

import { useEffect, useState } from 'react';
import { addDays, TimelineItem } from '@/lib/prep-timeline';
import Icon from './ui/Icon';
import { badge } from './ui/styles';

const TAG_LABEL: Record<TimelineItem['tag'], string> = {
  entry: '手続き',
  travel: '移動・宿',
  gear: '機材',
  body: 'コンディション',
  race: 'レース',
};

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

function formatDate(date: Date): string {
  return `${date.getUTCMonth() + 1}/${date.getUTCDate()}(${WEEKDAYS[date.getUTCDay()]})`;
}

function relativeLabel(daysBefore: number): string {
  if (daysBefore === 0) return 'RACE DAY';
  return daysBefore > 0 ? `${daysBefore}日前` : `${-daysBefore}日後`;
}

interface Props {
  items: TimelineItem[];
  /** YYYY-MM-DD. Without it, items are shown relative to race day only. */
  raceDate?: string;
}

/**
 * Prep plan counted back from race day. With a known race date each step gets a calendar
 * date, steps already behind today are dimmed and the next one is highlighted. "Today" is
 * read after mount so the static HTML never disagrees with the client.
 */
export default function PrepTimeline({ items, raceDate }: Props) {
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => {
    const now = new Date();
    setToday(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
  }, []);

  const race = raceDate ? new Date(`${raceDate}T00:00:00Z`) : null;
  const dated = items.map((item) => ({ item, date: race ? addDays(race, -item.daysBefore) : null }));
  const nextIndex =
    today && race ? dated.findIndex(({ date }) => date !== null && date.getTime() >= today.getTime()) : -1;

  return (
    <ol className="relative ml-2 border-l border-control space-y-5">
      {dated.map(({ item, date }, i) => {
        const past = nextIndex === -1 ? today !== null && race !== null : i < nextIndex;
        const next = i === nextIndex;
        const raceDay = item.daysBefore === 0;
        return (
          <li key={`${item.daysBefore}-${item.title}`} className="relative pl-6">
            <span
              className={
                'absolute -left-[7px] top-5 h-3.5 w-3.5 rounded-full border-2 ring-4 ring-paper ' +
                (past ? 'border-control bg-control' : raceDay || next ? 'border-ink bg-lime' : 'border-ink bg-paper')
              }
              aria-hidden
            />
            <div
              className={
                'rounded-lg border p-4 transition-colors ' +
                (next
                  ? 'border-ink bg-lime-soft'
                  : raceDay
                  ? 'border-ink bg-surface'
                  : 'border-line bg-surface')
              }
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1.5">
                <span
                  className={
                    'text-xs font-bold tabular-nums ' +
                    (past ? 'text-muted' : 'text-ink')
                  }
                >
                  {relativeLabel(item.daysBefore)}
                </span>
                {date && <span className="text-xs tabular-nums text-muted">{formatDate(date)}</span>}
                <span className="text-xs text-muted">{TAG_LABEL[item.tag]}</span>
                {next && (
                  <span className={`${badge('accent')} ml-auto`}>次にやること</span>
                )}
                {past && (
                  <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted">
                    <Icon name="clock" size={14} />
                    期限を過ぎた項目
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-ink mb-1">{item.title}</p>
              <p className="text-sm text-muted leading-relaxed">{item.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
