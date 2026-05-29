'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { BriefingInput, Sport, SPORT_LABELS } from '@/lib/types';
import { RACES, SPORT_ICON } from '@/lib/races';
import LoadingScreen from '@/components/LoadingScreen';

const VALID_SPORTS: Sport[] = ['triathlon', 'marathon', 'hyrox', 'ultramarathon', 'other'];

const PASSPORT_COUNTRIES = [
  '日本', 'アメリカ', 'イギリス', 'ドイツ', 'フランス',
  'オーストラリア', 'カナダ', '韓国', '中国', 'シンガポール', 'その他',
];

const DEPARTURE_COUNTRIES = [
  '日本', 'アメリカ', 'イギリス', 'ドイツ', 'フランス',
  'オーストラリア', 'カナダ', '韓国', 'シンガポール',
];

const SPORT_OPTIONS: { value: Sport; icon: string; label: string }[] = [
  { value: 'triathlon', icon: '🏊', label: 'Triathlon' },
  { value: 'marathon', icon: '🏃', label: 'Marathon' },
  { value: 'hyrox', icon: '💪', label: 'HYROX' },
  { value: 'ultramarathon', icon: '🥾', label: 'Ultra' },
  { value: 'other', icon: '⚡', label: 'Other' },
];

export default function InputForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuggest, setShowSuggest] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [prefilled, setPrefilled] = useState(false);
  const raceWrapRef = useRef<HTMLDivElement>(null);

  const [form, setForm] = useState<BriefingInput>({
    raceName: '',
    departureCountry: '日本',
    departureCity: '',
    sport: 'triathlon',
    passportCountry: '日本',
    travelDate: '',
  });

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (raceWrapRef.current && !raceWrapRef.current.contains(e.target as Node)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const suggestions = (() => {
    const q = form.raceName.trim().toLowerCase();
    if (!q) return [];
    return RACES.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.nameJa.toLowerCase().includes(q) ||
        r.country.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q),
    ).slice(0, 6);
  })();

  useEffect(() => {
    const race = searchParams.get('race');
    const sport = searchParams.get('sport');
    if (race || sport) {
      setForm((f) => ({
        ...f,
        raceName: race ? race : f.raceName,
        sport: sport && VALID_SPORTS.includes(sport as Sport) ? (sport as Sport) : f.sport,
      }));
      setPrefilled(true);
    }
  }, [searchParams]);

  const EXAMPLES: { label: string; race: string; sport: Sport }[] = [
    { label: '🏊 IRONMAN Texas', race: 'IRONMAN Texas', sport: 'triathlon' },
    { label: '🏃 Berlin Marathon', race: 'Berlin Marathon', sport: 'marathon' },
    { label: '💪 HYROX Singapore', race: 'HYROX Singapore', sport: 'hyrox' },
  ];

  const fillExample = (race: string, sport: Sport) => {
    setForm((f) => ({ ...f, raceName: race, sport }));
    setPrefilled(false);
    setShowSuggest(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok || data.status === 'error') {
        throw new Error(data.error || 'エラーが発生しました');
      }

      const id = data.id as string;
      sessionStorage.setItem(`briefing_${id}`, JSON.stringify(data.briefing));
      router.push(`/briefing/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
      setLoading(false);
    }
  };

  const inputClass =
    'w-full px-4 py-3 rounded-lg bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-700 text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-green-500 dark:focus:border-lime-400 focus:ring-2 focus:ring-green-500/20 dark:focus:ring-lime-400/20 transition';
  const labelClass = 'block text-[11px] font-semibold uppercase tracking-[0.18em] text-gray-500 dark:text-zinc-400 mb-2';

  if (loading) {
    return (
      <div className="fixed inset-0 z-50">
        <LoadingScreen />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div ref={raceWrapRef}>
        {prefilled && (
          <div className="mb-2 flex items-center gap-2 px-3 py-1.5 rounded-md border border-lime-400/30 bg-lime-400/5 text-[11px] text-lime-300">
            <span>✓</span>
            <span>大会ディレクトリから自動入力しました</span>
          </div>
        )}
        <div className="flex items-center justify-between mb-2">
          <label htmlFor="raceName" className={labelClass + ' mb-0'}>
            レース名 <span className="text-zinc-600 normal-case tracking-normal text-[10px]">(Race)</span> <span className="text-lime-400">*</span>
          </label>
          <Link
            href="/races"
            className="text-[10px] uppercase tracking-[0.18em] font-bold text-zinc-500 hover:text-lime-300 transition-colors"
          >
            一覧から探す →
          </Link>
        </div>
        <div className="relative">
          <input
            id="raceName"
            type="text"
            required
            autoComplete="off"
            placeholder="例: IRONMAN Texas / Berlin Marathon"
            className={inputClass}
            value={form.raceName}
            onChange={(e) => {
              setForm({ ...form, raceName: e.target.value });
              setShowSuggest(true);
              setActiveIdx(-1);
            }}
            onFocus={() => setShowSuggest(true)}
            onKeyDown={(e) => {
              if (!showSuggest || suggestions.length === 0) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(i - 1, -1));
              } else if (e.key === 'Enter' && activeIdx >= 0) {
                e.preventDefault();
                const r = suggestions[activeIdx];
                setForm({ ...form, raceName: r.name, sport: r.sport });
                setShowSuggest(false);
              } else if (e.key === 'Escape') {
                setShowSuggest(false);
              }
            }}
          />

          {showSuggest && suggestions.length > 0 && (
            <ul className="absolute z-30 left-0 right-0 mt-1 max-h-72 overflow-auto rounded-lg border border-zinc-700 bg-zinc-950 shadow-xl shadow-black/40">
              {suggestions.map((r, i) => (
                <li key={r.slug}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(i)}
                    onClick={() => {
                      setForm({ ...form, raceName: r.name, sport: r.sport });
                      setShowSuggest(false);
                    }}
                    className={
                      'w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ' +
                      (activeIdx === i
                        ? 'bg-zinc-800 border-l-2 border-lime-400 pl-[10px]'
                        : 'border-l-2 border-transparent hover:bg-zinc-900')
                    }
                  >
                    <span className="text-base">{r.countryFlag}</span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold text-white truncate">
                        {r.name}
                      </span>
                      <span className="block text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                        {r.city} · {r.monthLabel}
                      </span>
                    </span>
                    <span className="text-xs opacity-70 flex-shrink-0">{SPORT_ICON[r.sport]}</span>
                  </button>
                </li>
              ))}
              <li className="border-t border-zinc-800">
                <Link
                  href="/races"
                  className="flex items-center justify-between px-3 py-2 text-[11px] uppercase tracking-[0.18em] font-bold text-zinc-400 hover:text-lime-300 transition-colors"
                >
                  <span>大会一覧をすべて見る</span>
                  <span>→</span>
                </Link>
              </li>
            </ul>
          )}
        </div>
        <p className="mt-1.5 text-[10px] text-zinc-500">
          一覧にない大会も、自由に入力できます。
        </p>

        {!form.raceName && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="text-[10px] uppercase tracking-[0.18em] text-zinc-600 self-center mr-1">
              例
            </span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex.race}
                type="button"
                onClick={() => fillExample(ex.race, ex.sport)}
                className="text-[11px] px-2.5 py-1 rounded-md border border-zinc-700 bg-zinc-900/60 text-zinc-300 hover:border-lime-400/60 hover:text-lime-300 hover:bg-zinc-900 transition-all"
              >
                {ex.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <label className={labelClass}>
          Sport <span className="text-lime-400">*</span>
        </label>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {SPORT_OPTIONS.map((opt) => {
            const active = form.sport === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setForm({ ...form, sport: opt.value })}
                className={
                  'group relative flex flex-col items-center justify-center py-3 px-2 rounded-lg border text-xs font-semibold transition-all ' +
                  (active
                    ? 'bg-gradient-to-br from-cyan-400/15 to-lime-400/15 border-lime-400 text-white shadow-[0_0_0_1px_rgba(163,230,53,0.5),0_8px_24px_-8px_rgba(163,230,53,0.4)]'
                    : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200')
                }
                aria-pressed={active}
              >
                <span className="text-lg mb-1">{opt.icon}</span>
                <span className="tracking-wide">{opt.label}</span>
                {active && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-lime-400" />
                )}
              </button>
            );
          })}
        </div>
        <input type="hidden" name="sport" value={form.sport} />
        <span className="sr-only" aria-live="polite">
          選択中: {SPORT_LABELS[form.sport]}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="departureCountry" className={labelClass}>
            出発国 <span className="text-lime-400">*</span>
          </label>
          <select
            id="departureCountry"
            required
            className={inputClass}
            value={form.departureCountry}
            onChange={(e) => setForm({ ...form, departureCountry: e.target.value })}
          >
            {DEPARTURE_COUNTRIES.map((c) => (
              <option key={c} value={c} className="bg-zinc-900">{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="departureCity" className={labelClass}>
            出発都市 <span className="text-lime-400">*</span>
          </label>
          <input
            id="departureCity"
            type="text"
            required
            placeholder="例: 東京, 大阪"
            className={inputClass}
            value={form.departureCity}
            onChange={(e) => setForm({ ...form, departureCity: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="passportCountry" className={labelClass}>
            パスポート <span className="text-lime-400">*</span>
          </label>
          <select
            id="passportCountry"
            required
            className={inputClass}
            value={form.passportCountry}
            onChange={(e) => setForm({ ...form, passportCountry: e.target.value })}
          >
            {PASSPORT_COUNTRIES.map((c) => (
              <option key={c} value={c} className="bg-zinc-900">{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="travelDate" className={labelClass}>
            出発予定日（任意）
          </label>
          <input
            id="travelDate"
            type="date"
            className={inputClass}
            value={form.travelDate}
            onChange={(e) => setForm({ ...form, travelDate: e.target.value })}
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-950/40 border border-red-800/60 rounded-lg">
          <div className="flex items-start gap-3">
            <span className="text-red-400 text-base leading-tight">⚠</span>
            <div className="flex-1 min-w-0">
              <p className="text-red-300 text-sm font-semibold mb-1">生成に失敗しました</p>
              <p className="text-red-300/80 text-xs leading-relaxed">{error}</p>
              <button
                type="button"
                onClick={() => setError(null)}
                className="mt-3 text-[11px] uppercase tracking-[0.18em] font-bold text-red-300 hover:text-red-200 underline underline-offset-2"
              >
                閉じてもう一度試す
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <button
          type="submit"
          disabled={loading}
          className="group relative w-full overflow-hidden rounded-lg font-black uppercase tracking-[0.18em] text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="absolute inset-0 bg-gradient-to-r from-cyan-400 via-emerald-400 to-lime-400" />
          <span className="absolute inset-0 bg-gradient-to-r from-cyan-300 via-emerald-300 to-lime-300 opacity-0 group-hover:opacity-100 transition-opacity" />
          <span className="absolute inset-0 shadow-[0_8px_30px_-6px_rgba(163,230,53,0.5)] group-hover:shadow-[0_10px_40px_-6px_rgba(163,230,53,0.7)] transition-shadow rounded-lg" />
          <span className="relative flex items-center justify-center gap-2 py-4 px-6 text-zinc-950">
            {loading ? '生成中...' : '遠征プランを作成'}
            {!loading && <span className="group-hover:translate-x-1 transition-transform">→</span>}
          </span>
        </button>
        <p className="text-center text-[10px] uppercase tracking-[0.18em] text-zinc-500 font-medium">
          約60秒で生成 · 同条件2回目以降は即時表示
        </p>
      </div>
    </form>
  );
}
