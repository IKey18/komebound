'use client';

import { useEffect, useState } from 'react';

const STEPS = [
  'ビザ・入国情報を確認',
  'フライトと空港アクセスを調査',
  '宿泊エリアをピックアップ',
  'カーボローディング対応店を検索',
  '気候データを取得',
  '機材輸送ルールを確認',
  '通貨と決済をチェック',
  '注意事項をまとめる',
  '現地アプリをリストアップ',
  '遠征プランを仕上げ中',
];

const ESTIMATED_SECONDS = 50;

export default function LoadingScreen() {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const progress = Math.min((elapsed / ESTIMATED_SECONDS) * 92, 92);
  const currentStep = Math.min(
    Math.floor((elapsed / ESTIMATED_SECONDS) * STEPS.length),
    STEPS.length - 1,
  );
  const remaining = Math.max(ESTIMATED_SECONDS - elapsed, 0);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 bg-white dark:bg-zinc-950">
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

      <div className="relative w-full max-w-md text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-8 rounded-full border border-green-500/30 dark:border-lime-400/30 bg-green-500/5 dark:bg-lime-400/5 text-[11px] uppercase tracking-[0.2em] text-green-700 dark:text-lime-300">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 dark:bg-lime-400 animate-pulse" />
          Building Your Plan
        </div>

        <div className="relative w-24 h-24 mx-auto mb-8">
          <div className="absolute inset-0 rounded-full border-2 border-gray-200 dark:border-zinc-800" />
          <div className="absolute inset-0 rounded-full border-2 border-green-500 dark:border-lime-400 border-t-transparent animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center text-3xl">🏁</div>
        </div>

        <h2 className="text-2xl font-black uppercase tracking-tight text-gray-900 dark:text-white mb-2">
          準備中
        </h2>
        <p className="text-green-600 dark:text-lime-400 text-sm font-medium h-5 mb-8">
          {STEPS[currentStep]}...
        </p>

        <div className="w-full">
          <div className="flex justify-between text-[10px] uppercase tracking-[0.18em] text-gray-400 dark:text-zinc-500 mb-2 font-medium">
            <span>{Math.round(progress)}% complete</span>
            <span>{remaining > 0 ? `est. ${remaining}s` : 'almost done'}</span>
          </div>
          <div className="w-full bg-gray-100 dark:bg-zinc-900 rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-green-500 to-emerald-500 dark:from-lime-400 dark:to-emerald-400 rounded-full transition-all duration-1000 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <p className="mt-10 text-[11px] uppercase tracking-[0.25em] text-gray-300 dark:text-zinc-600">
          {STEPS.length} sections · web search · live data
        </p>
      </div>
    </div>
  );
}
