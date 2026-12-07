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
      const raw = localStorage.getItem('komebound_history');
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);

  if (history.length === 0) return null;

  return (
    <section className="max-w-2xl mx-auto mt-10">
      <div className="flex items-center gap-3 mb-4">
        <p className="text-[11px] uppercase tracking-[0.25em] text-zinc-400 font-bold">
          Recent Plans
        </p>
        <span className="flex-1 h-px bg-gradient-to-r from-zinc-800 to-transparent" />
      </div>
      <div className="flex flex-col gap-2">
        {history.map((entry) => (
          <Link
            key={entry.id}
            href={`/briefing/${entry.id}`}
            className="group flex items-center gap-3 px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-900/40 hover:border-lime-400/40 hover:bg-zinc-900 transition-all"
          >
            <span className="text-lg flex-shrink-0">{SPORT_ICON[entry.sport] ?? '⚡'}</span>
            <span className="flex-1 text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors truncate">
              {entry.raceName}
            </span>
            <span className="text-[10px] uppercase tracking-widest text-zinc-400 flex-shrink-0">
              {new Date(entry.viewedAt).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })}
            </span>
            <span className="text-zinc-600 group-hover:text-lime-400 transition-colors text-sm flex-shrink-0">
              →
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
