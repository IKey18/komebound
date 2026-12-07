'use client';

import { useEffect, useRef, useState } from 'react';
import { SECTION_KEYS, SECTION_TITLES } from '@/lib/types';
import { EMPTY_PROGRESS, LiveProgress, progressRatio } from '@/lib/generate-events';

const TIPS = [
  'IRONMAN Texas のフィニッシャー平均完走時間は約 12 時間。',
  'バイク輸送はベトナム航空ほか多くの航空会社で事前申請必須。',
  '海外マラソンは制限時間が日本より厳しい大会が多い（5-6時間）。',
  '時差ボケ対策はレース 3 日前から現地時間で生活するのが鉄則。',
  '機内預け荷物のロストバゲージ対策に、補給食 1 日分は機内持込推奨。',
  'カーボローディングは大会 3 日前から、1日 8-10g/kg 体重が目安。',
  '南半球レース（ニュージーランド・オーストラリア）は日本と季節逆転。',
  '空港から会場までの移動手段は、レース 1 週間前に必ず確認。',
  '熱帯レースは熱中症対策にアイススラリーが効く（コンビニ氷で代用可）。',
  'HYROX は会場で機材提供、自分で運ぶ必要なし。シューズだけは必須。',
];

const VISIBLE_SEARCHES = 4;
const ORGANIZING_AFTER_SECONDS = 6;

interface Props {
  raceName?: string;
  progress?: LiveProgress;
}

export default function LoadingScreen({ raceName, progress = EMPTY_PROGRESS }: Props) {
  const [elapsed, setElapsed] = useState(0);
  const [tipIdx, setTipIdx] = useState(() => Math.floor(Math.random() * TIPS.length));
  const shownRatio = useRef(0);

  useEffect(() => {
    const t = setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTipIdx((i) => (i + 1) % TIPS.length), 7000);
    return () => clearInterval(t);
  }, []);

  // The bar only ever moves forward, even when the phase switches from time-based research
  // progress to section-based writing progress.
  shownRatio.current = Math.max(shownRatio.current, progressRatio(progress, elapsed));
  const percent = Math.round(shownRatio.current * 100);

  // When searching has gone quiet but no section has started, the model is cross-checking
  // what it found; say so rather than leaving the last search looking stuck.
  const lastSearch = useRef({ count: 0, at: 0 });
  if (progress.searches.length !== lastSearch.current.count) {
    lastSearch.current = { count: progress.searches.length, at: elapsed };
  }
  const writing = progress.sections.length > 0;
  const organizing =
    !writing && progress.searches.length > 0 && elapsed - lastSearch.current.at >= ORGANIZING_AFTER_SECONDS;
  const phase = writing
    ? { badge: 'Writing Your Plan', note: '集めた情報をもとに、9 つの項目をまとめています。' }
    : organizing
    ? { badge: 'Organizing', note: '集めた情報を照らし合わせて整理しています。' }
    : { badge: 'Researching', note: '公式サイトや最新の情報を検索しています。' };
  const activeSection = progress.sections[progress.sections.length - 1];
  const recentSearches = progress.searches.slice(-VISIBLE_SEARCHES);
  const hiddenSearches = progress.searches.length - recentSearches.length;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 py-10 bg-zinc-950 relative overflow-y-auto">
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

      <div className="relative w-full max-w-lg">
        {/* Phase */}
        <div className="flex items-center justify-between mb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-lime-400/30 bg-lime-400/5 text-[11px] uppercase tracking-[0.2em] text-lime-300">
            <span className="w-1.5 h-1.5 rounded-full bg-lime-400 animate-pulse" />
            {phase.badge}
          </div>
          <span className="text-[11px] tabular-nums uppercase tracking-[0.18em] text-zinc-400">
            {elapsed}s
          </span>
        </div>

        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white mb-1 truncate">
          {raceName || '遠征プラン'}
        </h2>
        <p className="text-xs text-zinc-400 mb-6">{phase.note}</p>

        {/* Progress */}
        <div
          className="mb-6"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="遠征プランの作成状況"
        >
          <div className="flex items-end justify-between mb-2">
            <span className="text-3xl font-black tabular-nums text-white leading-none">
              {percent}
              <span className="text-base text-zinc-400 ml-0.5">%</span>
            </span>
            <span className="text-[10px] uppercase tracking-[0.18em] text-zinc-400 font-medium">
              {progress.sources > 0 ? `情報源 ${progress.sources} 件を確認` : '通常 60 秒ほど'}
            </span>
          </div>
          <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-lime-400 rounded-full transition-[width] duration-700 ease-out"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {/* Live research feed */}
        <div className="mb-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <p className="text-[10px] uppercase tracking-[0.22em] text-zinc-400 font-bold mb-3">
            Live Research
          </p>
          <ul className="space-y-2 min-h-[5.5rem]" aria-live="polite">
            {recentSearches.length === 0 && (
              <li className="flex items-center gap-2 text-xs text-zinc-400">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-lime-400 animate-pulse" />
                調査の準備をしています…
              </li>
            )}
            {hiddenSearches > 0 && (
              <li className="text-[10px] text-zinc-400 pl-6">ほか {hiddenSearches} 件の検索</li>
            )}
            {recentSearches.map((query, i) => {
              const latest = i === recentSearches.length - 1 && !writing && !organizing;
              return (
                <li
                  key={query}
                  className={
                    'flex items-start gap-2 text-xs animate-[kb-fade-in_0.4s_ease-out] ' +
                    (latest ? 'text-lime-200' : 'text-zinc-400')
                  }
                >
                  <span className="w-4 flex-shrink-0 text-center" aria-hidden>
                    {latest ? '🔎' : <span className="text-lime-400">✓</span>}
                  </span>
                  <span className="min-w-0 break-words">{query}</span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Sections */}
        <ul className="grid grid-cols-3 gap-1.5 mb-8">
          {SECTION_KEYS.map((key) => {
            const started = progress.sections.includes(key);
            const active = key === activeSection;
            const done = started && !active;
            const [emoji, ...words] = SECTION_TITLES[key].split(' ');
            return (
              <li
                key={key}
                className={
                  'flex items-center gap-1.5 px-2 py-2 rounded-lg border text-[11px] leading-tight transition-colors ' +
                  (active
                    ? 'border-lime-400/70 bg-lime-400/10 text-lime-200'
                    : done
                    ? 'border-zinc-700 bg-zinc-900 text-zinc-300'
                    : 'border-zinc-800/70 text-zinc-400')
                }
              >
                <span className={started ? '' : 'opacity-40 grayscale'} aria-hidden>
                  {emoji}
                </span>
                <span className="min-w-0 truncate">{words.join(' ')}</span>
                <span className="ml-auto flex-shrink-0">
                  {done && <span className="text-lime-400">✓</span>}
                  {active && (
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-lime-400 animate-pulse" />
                  )}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="border-t border-zinc-800 pt-5 text-center">
          <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-400 font-bold mb-2">
            Did you know
          </p>
          <p className="text-xs text-zinc-400 leading-relaxed min-h-[3rem]">{TIPS[tipIdx]}</p>
        </div>
      </div>
    </div>
  );
}
