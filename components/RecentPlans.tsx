'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { HistoryEntry, isSport } from '@/lib/types';
import { readHistory } from '@/lib/plan-store';
import Icon, { SPORT_ICONS } from './ui/Icon';
import { cardLink } from './ui/styles';

export default function RecentPlans() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    try {
      setHistory(readHistory(localStorage));
    } catch {}
  }, []);

  if (history.length === 0) return null;

  return (
    <section className="max-w-2xl mx-auto mt-10">
      <h2 className="mb-3 text-base font-bold text-ink">最近のプラン</h2>
      <div className="flex flex-col gap-2">
        {history.map((entry) => (
          <Link
            key={entry.id}
            href={`/briefing/${entry.id}`}
            className={`${cardLink} flex min-h-[52px] items-center gap-3 px-4 py-3`}
          >
            <Icon name={SPORT_ICONS[isSport(entry.sport) ? entry.sport : 'other']} size={20} />
            <span className="flex-1 truncate text-sm font-bold text-ink">
              {entry.raceName}
            </span>
            <span className="text-xs text-muted flex-shrink-0">
              {new Date(entry.viewedAt).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })}
            </span>
            <Icon name="arrowRight" />
          </Link>
        ))}
      </div>
    </section>
  );
}
