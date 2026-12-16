'use client';

import { useMemo, useState } from 'react';
import { RACES } from '@/lib/races';
import { Sport, SPORT_LABELS } from '@/lib/types';
import RaceCard from './RaceCard';
import WorldMap from './WorldMap';
import Icon from './ui/Icon';
import { button, field, toggle } from './ui/styles';

type ViewMode = 'grid' | 'map';

type FilterSport = Sport | 'all';
type FilterMonth = number | 'all';

const SPORT_FILTERS: { value: FilterSport; label: string }[] = [
  { value: 'all', label: 'すべて' },
  { value: 'triathlon', label: SPORT_LABELS.triathlon },
  { value: 'marathon', label: SPORT_LABELS.marathon },
  { value: 'hyrox', label: SPORT_LABELS.hyrox },
  { value: 'ultramarathon', label: SPORT_LABELS.ultramarathon },
];

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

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
      <div className="mb-5 flex gap-2" role="group" aria-label="表示の切り替え">
        {(['grid', 'map'] as ViewMode[]).map((m) => {
          const active = view === m;
          return (
            <button
              type="button"
              key={m}
              onClick={() => setView(m)}
              aria-pressed={active}
              className={toggle(active)}
            >
              <Icon name={m === 'grid' ? 'grid' : 'globe'} size={16} />
              {m === 'grid' ? '一覧' : '地図'}
            </button>
          );
        })}
      </div>

      {/* Sport + search row */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="種目">
          {SPORT_FILTERS.map((f) => {
            const active = sport === f.value;
            return (
              <button
                type="button"
                key={f.value}
                onClick={() => setSport(f.value)}
                aria-pressed={active}
                className={toggle(active)}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="relative md:w-72">
          <Icon
            name="search"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            aria-label="大会を検索"
            placeholder="大会名・都市・国で検索"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${field} !pl-10`}
          />
        </div>
      </div>

      {/* Month chips */}
      <div className="mb-6">
        <p className="mb-2 text-sm font-bold text-ink" id="month-label">開催月</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby="month-label">
          <button
            type="button"
            onClick={() => setMonth('all')}
            aria-pressed={month === 'all'}
            className={toggle(month === 'all')}
          >
            すべて
          </button>
          {MONTHS.map((monthNum) => {
            const count = monthCounts[monthNum];
            const disabled = count === 0;
            const active = month === monthNum;
            return (
              <button
                type="button"
                key={monthNum}
                onClick={() => !disabled && setMonth(monthNum)}
                disabled={disabled}
                aria-pressed={active}
                className={toggle(active)}
              >
                {monthNum}月
                {!disabled && !active && (
                  <span className="text-xs font-normal text-muted">{count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Result counter */}
      <div className="flex items-baseline justify-between mb-4">
        <p className="text-xs text-muted font-bold">
          {filtered.length}大会
          {hasFilter && (
            <button
              type="button"
              onClick={resetAll}
              className="ml-3 text-sm font-bold text-moss underline underline-offset-4 hover:text-ink"
            >
              条件をリセット
            </button>
          )}
        </p>
        <p className="text-xs text-muted">開催月順</p>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="mb-2 font-bold text-ink">該当する大会が見つかりません</p>
          <p className="mb-5 text-sm text-muted">条件を減らすか、別の言葉で検索してください。</p>
          <button type="button" onClick={resetAll} className={button('secondary')}>
            条件をリセット
          </button>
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
