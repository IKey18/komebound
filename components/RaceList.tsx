'use client';

import { useMemo, useState } from 'react';
import { RACES } from '@/lib/races';
import { Sport, SPORT_LABELS } from '@/lib/types';
import RaceCard from './RaceCard';
import WorldMap from './WorldMap';

type ViewMode = 'grid' | 'map';

type FilterSport = Sport | 'all';
type FilterMonth = number | 'all';

const SPORT_FILTERS: { value: FilterSport; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'triathlon', label: SPORT_LABELS.triathlon },
  { value: 'marathon', label: SPORT_LABELS.marathon },
  { value: 'hyrox', label: SPORT_LABELS.hyrox },
  { value: 'ultramarathon', label: SPORT_LABELS.ultramarathon },
];

const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export default function RaceList() {
  const [sport, setSport] = useState<FilterSport>('all');
  const [month, setMonth] = useState<FilterMonth>('all');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ViewMode>('grid');

  // Counts per month (in current sport filter) for visual cue
  const monthCounts = useMemo(() => {
    const counts = new Array(13).fill(0);
    for (const r of RACES) {
      if (sport !== 'all' && r.sport !== sport) continue;
      counts[r.month] += 1;
    }
    return counts;
  }, [sport]);

  const filtered = useMemo(() => {
    return RACES.filter((r) => {
      if (sport !== 'all' && r.sport !== sport) return false;
      if (month !== 'all' && r.month !== month) return false;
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
  }, [sport, month, query]);

  const resetAll = () => {
    setSport('all');
    setMonth('all');
    setQuery('');
  };

  const hasFilter = sport !== 'all' || month !== 'all' || query.trim();

  return (
    <div>
      {/* View toggle */}
      <div className="flex items-center gap-1 mb-5 p-1 rounded-lg bg-zinc-900/60 border border-zinc-800 w-fit">
        {(['grid', 'map'] as ViewMode[]).map((m) => {
          const active = view === m;
          return (
            <button
              key={m}
              onClick={() => setView(m)}
              className={
                'px-3 py-1.5 rounded-md text-[11px] font-bold uppercase tracking-[0.18em] transition-all flex items-center gap-1.5 ' +
                (active
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-500 hover:text-zinc-300')
              }
            >
              <span>{m === 'grid' ? '▦' : '🌐'}</span>
              <span>{m === 'grid' ? 'Grid' : 'Map'}</span>
            </button>
          );
        })}
      </div>

      {/* Sport + search row */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
        <div className="flex flex-wrap gap-2">
          {SPORT_FILTERS.map((f) => {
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
            placeholder="大会名・都市・国で検索"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-lime-400 focus:ring-2 focus:ring-lime-400/20 transition"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">🔍</span>
        </div>
      </div>

      {/* Month chips */}
      <div className="mb-6">
        <p className="text-[10px] uppercase tracking-[0.22em] text-zinc-500 font-bold mb-2">
          Race month
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setMonth('all')}
            className={
              'px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-widest transition-all ' +
              (month === 'all'
                ? 'bg-zinc-800 text-white border border-zinc-600'
                : 'bg-zinc-900/40 text-zinc-500 border border-transparent hover:text-zinc-300')
            }
          >
            All
          </button>
          {MONTH_LABELS.map((m, idx) => {
            const monthNum = idx + 1;
            const count = monthCounts[monthNum];
            const disabled = count === 0;
            const active = month === monthNum;
            return (
              <button
                key={m}
                onClick={() => !disabled && setMonth(monthNum)}
                disabled={disabled}
                className={
                  'px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-widest transition-all ' +
                  (active
                    ? 'bg-lime-400 text-zinc-950 shadow-[0_4px_12px_-4px_rgba(163,230,53,0.5)]'
                    : disabled
                    ? 'text-zinc-700 cursor-not-allowed'
                    : 'bg-zinc-900/40 text-zinc-400 border border-transparent hover:text-white hover:bg-zinc-900')
                }
              >
                {m}
                {!disabled && !active && (
                  <span className="ml-1 text-[9px] text-zinc-600">{count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Result counter */}
      <div className="flex items-baseline justify-between mb-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-500 font-semibold">
          {filtered.length} {filtered.length === 1 ? 'race' : 'races'}
          {hasFilter && (
            <button
              onClick={resetAll}
              className="ml-3 text-lime-400 hover:text-lime-300 normal-case tracking-normal font-medium text-[11px]"
            >
              フィルタをリセット →
            </button>
          )}
        </p>
        <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-600">sorted by month</p>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-zinc-400 mb-2">該当する大会が見つかりません</p>
          <p className="text-xs text-zinc-600">フィルター・検索条件を変えてみてください</p>
        </div>
      ) : view === 'map' ? (
        <WorldMap races={filtered} />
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
