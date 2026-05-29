'use client';

import { useEffect, useState } from 'react';

interface Step {
  label: string;
  weight: number; // proportional time
}

const STEPS: Step[] = [
  { label: 'ビザ・入国情報を確認', weight: 1.0 },
  { label: 'フライトと空港アクセスを調査', weight: 1.2 },
  { label: '宿泊エリアをピックアップ', weight: 0.8 },
  { label: 'カーボローディング対応店を検索', weight: 0.8 },
  { label: '気候データを取得', weight: 0.6 },
  { label: '機材輸送ルールを確認', weight: 1.2 },
  { label: '通貨と決済をチェック', weight: 0.6 },
  { label: '注意事項をまとめる', weight: 0.8 },
  { label: '現地アプリをリストアップ', weight: 0.6 },
  { label: '遠征プランを仕上げ中', weight: 0.4 },
];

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

const TOTAL_WEIGHT = STEPS.reduce((s, x) => s + x.weight, 0);
const ESTIMATED_SECONDS = 50;

export default function LoadingScreen() {
  const [elapsed, setElapsed] = useState(0);
  const [tipIdx, setTipIdx] = useState(() => Math.floor(Math.random() * TIPS.length));

  useEffect(() => {
    const t = setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTipIdx((i) => (i + 1) % TIPS.length), 7000);
    return () => clearInterval(t);
  }, []);

  // Compute which step we're on based on cumulative weight
  const targetProgress = Math.min(elapsed / ESTIMATED_SECONDS, 0.92);
  const totalProgressWeight = targetProgress * TOTAL_WEIGHT;
  let cum = 0;
  let activeIdx = 0;
  for (let i = 0; i < STEPS.length; i++) {
    cum += STEPS[i].weight;
    if (totalProgressWeight < cum) {
      activeIdx = i;
      break;
    }
    activeIdx = i;
  }
  const progress = Math.round(targetProgress * 100);
  const remaining = Math.max(ESTIMATED_SECONDS - elapsed, 0);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 bg-zinc-950 relative">
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

      <div className="relative w-full max-w-md text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-7 rounded-full border border-lime-400/30 bg-lime-400/5 text-[11px] uppercase tracking-[0.2em] text-lime-300">
          <span className="w-1.5 h-1.5 rounded-full bg-lime-400 animate-pulse" />
          Building Your Plan
        </div>

        <div className="relative w-20 h-20 mx-auto mb-6">
          <div className="absolute inset-0 rounded-full border-2 border-zinc-800" />
          <div className="absolute inset-0 rounded-full border-2 border-lime-400 border-t-transparent animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center text-3xl">🏁</div>
        </div>

        <h2 className="text-xl font-black uppercase tracking-tight text-white mb-6">
          準備中
        </h2>

        <ul className="text-left max-w-xs mx-auto mb-6 space-y-1.5">
          {STEPS.map((step, i) => {
            const isDone = i < activeIdx;
            const isActive = i === activeIdx;
            return (
              <li
                key={step.label}
                className={
                  'flex items-center gap-2 text-xs transition-all ' +
                  (isDone
                    ? 'text-zinc-500'
                    : isActive
                    ? 'text-lime-300 font-semibold'
                    : 'text-zinc-600')
                }
              >
                <span className="w-4 flex-shrink-0">
                  {isDone ? (
                    <span className="text-lime-400">✓</span>
                  ) : isActive ? (
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-lime-400 animate-pulse" />
                  ) : (
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-zinc-700" />
                  )}
                </span>
                <span className={isDone ? 'line-through' : ''}>{step.label}</span>
              </li>
            );
          })}
        </ul>

        <div className="w-full mb-8">
          <div className="flex justify-between text-[10px] uppercase tracking-[0.18em] text-zinc-500 mb-2 font-medium">
            <span>{progress}% complete</span>
            <span>{remaining > 0 ? `est. ${remaining}s` : 'almost done'}</span>
          </div>
          <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-lime-400 rounded-full transition-all duration-1000 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="border-t border-zinc-800 pt-5">
          <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-600 font-bold mb-2">
            Did you know
          </p>
          <p className="text-xs text-zinc-400 leading-relaxed min-h-[3rem]">
            {TIPS[tipIdx]}
          </p>
        </div>
      </div>
    </div>
  );
}
