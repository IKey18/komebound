'use client';

import { useMemo, useState } from 'react';
import { RACES } from '@/lib/races';
import { Sport, SPORT_LABELS } from '@/lib/types';
import RaceCard from './RaceCard';

type FilterSport = Sport | 'all';

const FILTERS: { value: FilterSport; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'triathlon', label: SPORT_LABELS.triathlon },
  { value: 'marathon', label: SPORT_LABELS.marathon },
  { value: 'hyrox', label: SPORT_LABELS.hyrox },
  { value: 'ultramarathon', label: SPORT_LABELS.ultramarathon },
];

export default function RaceList() {
  const [sport, setSport] = useState<FilterSport>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return RACES.filter((r) => {
      if (sport !== 'all' && r.sport !== sport) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.nameJa.toLowerCase().includes(q) ||
          r.country.toLowerCase().includes(q) ||
          r.city.toLowerCase().includes(q)
        );
      }
      return true;
    }).sort((a, b) => a.month - b.month);
  }, [sport, query]);

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = sport === f.value;
            return (
              <button
                key={f.value}
                onClick={() => setSport(f.value)}
                className={
                  'px-3 py-1.5 rounded-full border text-xs font-bold uppercase tracking-[0.18em] transition-all ' +
                  (active
                    ? 'bg-lime-400 border-lime-400 text-zinc-950 shadow-[0_4px_16px_-4px_rgba(163,230,53,0.5)]'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200')
                }
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="relative md:w-64">
          <input
            type="text"
            placeholder="Search race, city, country..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/20 transition"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">🔍</span>
        </div>
      </div>

      <div className="flex items-baseline justify-between mb-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-500 font-semibold">
          {filtered.length} {filtered.length === 1 ? 'race' : 'races'}
        </p>
        <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-600">
          sorted by month
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-zinc-400 mb-2">該当する大会が見つかりません</p>
          <p className="text-xs text-zinc-600">フィルター・検索条件を変えてみてください</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((race) => (
            <RaceCard key={race.slug} race={race} />
          ))}
        </div>
      )}
    </div>
  );
}
