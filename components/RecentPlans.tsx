'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { HistoryEntry } from '@/lib/types';

const SPORT_ICON: Record<string, string> = {
  triathlon: '🏊',
  marathon: '🏃',
  hyrox: '💪',
  ultramarathon: '🥾',
  other: '⚡',
};

export default function RecentPlans() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('raceready_history');
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);

  if (history.length === 0) return null;

  return (
    <section className="max-w-2xl mx-auto mt-10">
      <div className="flex items-center gap-3 mb-4">
        <p className="text-[11px] uppercase tracking-[0.25em] text-gray-400 dark:text-zinc-500 font-bold">
          Recent Plans
        </p>
        <span className="flex-1 h-px bg-gradient-to-r from-gray-200 dark:from-zinc-800 to-transparent" />
      </div>
      <div className="flex flex-col gap-2">
        {history.map((entry) => (
          <Link
            key={entry.id}
            href={`/briefing/${entry.id}`}
            className="group flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-green-400/60 dark:hover:border-lime-400/40 hover:bg-gray-50 dark:hover:bg-zinc-900 transition-all shadow-sm dark:shadow-none"
          >
            <span className="text-lg flex-shrink-0">{SPORT_ICON[entry.sport] ?? '⚡'}</span>
            <span className="flex-1 text-sm font-semibold text-gray-700 dark:text-zinc-200 group-hover:text-gray-900 dark:group-hover:text-white transition-colors truncate">
              {entry.raceName}
            </span>
            <span className="text-[10px] uppercase tracking-widest text-gray-400 dark:text-zinc-600 flex-shrink-0">
              {new Date(entry.viewedAt).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })}
            </span>
            <span className="text-gray-300 dark:text-zinc-600 group-hover:text-green-500 dark:group-hover:text-lime-400 transition-colors text-sm flex-shrink-0">
              →
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
