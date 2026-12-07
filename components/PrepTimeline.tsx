'use client';

import { useEffect, useState } from 'react';
import { addDays, TimelineItem } from '@/lib/prep-timeline';

const TAG_STYLE: Record<TimelineItem['tag'], { label: string; dot: string }> = {
  entry: { label: '手続き', dot: 'bg-cyan-400' },
  travel: { label: '移動・宿', dot: 'bg-sky-400' },
  gear: { label: '機材', dot: 'bg-amber-400' },
  body: { label: 'コンディション', dot: 'bg-violet-400' },
  race: { label: 'レース', dot: 'bg-lime-400' },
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
    <ol className="relative border-l border-zinc-800 ml-2 space-y-5">
      {dated.map(({ item, date }, i) => {
        const past = nextIndex === -1 ? today !== null && race !== null : i < nextIndex;
        const next = i === nextIndex;
        const style = TAG_STYLE[item.tag];
        return (
          <li key={`${item.daysBefore}-${item.title}`} className="relative pl-6">
            <span
              className={
                'absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-zinc-950 ' +
                (past ? 'bg-zinc-700' : style.dot) +
                (next ? ' animate-pulse' : '')
              }
              aria-hidden
            />
            <div
              className={
                'rounded-xl border p-4 transition-colors ' +
                (next
                  ? 'border-lime-400/60 bg-lime-400/5'
                  : item.daysBefore === 0
                  ? 'border-lime-400/30 bg-zinc-900/60'
                  : 'border-zinc-800 bg-zinc-900/40') +
                (past ? ' opacity-60' : '')
              }
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1.5">
                <span
                  className={
                    'text-[11px] font-black uppercase tracking-[0.16em] tabular-nums ' +
                    (item.daysBefore === 0 ? 'text-lime-300' : 'text-zinc-300')
                  }
                >
                  {relativeLabel(item.daysBefore)}
                </span>
                {date && <span className="text-[11px] tabular-nums text-zinc-400">{formatDate(date)}</span>}
                <span className="text-[10px] uppercase tracking-[0.16em] text-zinc-400">{style.label}</span>
                {next && (
                  <span className="ml-auto text-[10px] font-black uppercase tracking-[0.18em] text-lime-300">
                    Next →
                  </span>
                )}
                {past && <span className="ml-auto text-[10px] text-zinc-400">✓ 期限を過ぎた項目</span>}
              </div>
              <p className="text-sm font-bold text-white mb-1">{item.title}</p>
              <p className="text-xs text-zinc-400 leading-relaxed">{item.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
