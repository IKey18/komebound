'use client';

import { useState, useEffect } from 'react';
import { Sport } from '@/lib/types';

interface ChecklistItem {
  id: string;
  label: string;
  category: 'task' | 'pack';
  sports?: Sport[];
}

const ITEMS: ChecklistItem[] = [
  // 事前タスク（全スポーツ）
  { id: 'visa', label: 'ビザ申請・要否確認', category: 'task' },
  { id: 'insurance', label: '旅行保険加入', category: 'task' },
  { id: 'flight', label: 'フライト予約', category: 'task' },
  { id: 'hotel', label: 'ホテル予約', category: 'task' },
  { id: 'forex', label: '外貨両替・カード確認', category: 'task' },
  { id: 'esim', label: 'eSIM / SIMカード準備', category: 'task' },
  { id: 'entry', label: '大会エントリー確認', category: 'task' },
  { id: 'vaccine', label: 'ワクチン・健康証明確認', category: 'task' },
  // 事前タスク（スポーツ別）
  { id: 'bike_ship', label: 'バイク輸送会社予約', category: 'task', sports: ['triathlon'] },
  { id: 'pole_check', label: 'ポール受託手続き確認', category: 'task', sports: ['ultramarathon'] },

  // パッキング（全スポーツ共通）
  { id: 'passport', label: 'パスポート', category: 'pack' },
  { id: 'race_wear', label: 'レースウェア', category: 'pack' },
  { id: 'gps_watch', label: 'GPSウォッチ・充電器', category: 'pack' },
  { id: 'nutrition', label: '補給食（ジェル・ゼリー等）', category: 'pack' },
  { id: 'sunscreen', label: '日焼け止め', category: 'pack' },
  { id: 'first_aid', label: '常備薬・救急キット', category: 'pack' },
  // パッキング（トライアスロン）
  { id: 'wetsuit', label: 'ウェットスーツ', category: 'pack', sports: ['triathlon'] },
  { id: 'goggles', label: 'ゴーグル（予備含む）', category: 'pack', sports: ['triathlon'] },
  { id: 'helmet', label: 'ヘルメット', category: 'pack', sports: ['triathlon'] },
  { id: 'bike_shoes', label: 'バイクシューズ・ペダル', category: 'pack', sports: ['triathlon'] },
  { id: 'race_belt', label: 'レースベルト', category: 'pack', sports: ['triathlon'] },
  { id: 'co2', label: 'CO2カートリッジ（受託荷物に入れる）', category: 'pack', sports: ['triathlon'] },
  { id: 'tube_tool', label: 'チューブ・タイヤレバー・携帯工具', category: 'pack', sports: ['triathlon'] },
  { id: 'run_shoes_tri', label: 'ランシューズ', category: 'pack', sports: ['triathlon'] },
  // パッキング（マラソン）
  { id: 'race_shoes', label: 'レースシューズ（本命）', category: 'pack', sports: ['marathon'] },
  { id: 'spare_shoes', label: 'シューズ予備', category: 'pack', sports: ['marathon'] },
  { id: 'race_belt_m', label: '安全ピン or レースベルト', category: 'pack', sports: ['marathon'] },
  // パッキング（HYROX）
  { id: 'knee_sleeve', label: 'ニースリーブ', category: 'pack', sports: ['hyrox'] },
  { id: 'hybrid_shoes', label: 'ハイブリッドシューズ', category: 'pack', sports: ['hyrox'] },
  // パッキング（ウルトラマラソン）
  { id: 'trail_shoes', label: 'トレイルシューズ（複数ペア）', category: 'pack', sports: ['ultramarathon'] },
  { id: 'poles', label: 'トレッキングポール（受託必須）', category: 'pack', sports: ['ultramarathon'] },
  { id: 'vest', label: 'ランニングベスト・ハイドレーション', category: 'pack', sports: ['ultramarathon'] },
  { id: 'mandatory', label: '必須装備（ライト・ホイッスル・緊急シート）', category: 'pack', sports: ['ultramarathon'] },
  { id: 'rain_jacket', label: 'レインジャケット', category: 'pack', sports: ['ultramarathon'] },
];

interface ChecklistProps {
  sport: Sport;
  briefingId: string;
}

export default function Checklist({ sport, briefingId }: ChecklistProps) {
  const storageKey = `checklist_${briefingId}`;
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) setChecked(new Set(JSON.parse(stored)));
    } catch {}
    setMounted(true);
  }, [storageKey]);

  const toggle = (id: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem(storageKey, JSON.stringify([...next]));
      return next;
    });
  };

  const items = ITEMS.filter((item) => !item.sports || item.sports.includes(sport));
  const tasks = items.filter((i) => i.category === 'task');
  const packs = items.filter((i) => i.category === 'pack');
  const total = items.length;
  const done = items.filter((i) => checked.has(i.id)).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  if (!mounted) return null;

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
      <div className="px-5 pt-5 pb-4 border-b border-zinc-800">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">✅</span>
            <h3 className="text-base font-black tracking-tight text-white">遠征チェックリスト</h3>
          </div>
          <span className="text-sm font-bold text-lime-400">{done} / {total}</span>
        </div>
        <div className="w-full bg-zinc-800 rounded-full h-1.5">
          <div
            className="h-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-lime-400 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        {pct === 100 && (
          <p className="mt-2 text-xs text-lime-400 font-bold">準備完了！ 行ってらっしゃい！</p>
        )}
      </div>

      <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-6">
        <CheckSection title="事前タスク" icon="📋" items={tasks} checked={checked} toggle={toggle} />
        <CheckSection title="パッキング" icon="🎒" items={packs} checked={checked} toggle={toggle} />
      </div>
    </div>
  );
}

function CheckSection({
  title, icon, items, checked, toggle,
}: {
  title: string;
  icon: string;
  items: ChecklistItem[];
  checked: Set<string>;
  toggle: (id: string) => void;
}) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-400 font-bold mb-3 flex items-center gap-1.5">
        <span>{icon}</span>
        {title}
      </p>
      <ul className="space-y-2">
        {items.map((item) => {
          const isDone = checked.has(item.id);
          return (
            <li key={item.id}>
              <label className="flex items-start gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={isDone}
                  onChange={() => toggle(item.id)}
                  className="sr-only"
                />
                <span
                  className={`flex-shrink-0 mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                    isDone ? 'bg-lime-400 border-lime-400' : 'border-zinc-600 group-hover:border-zinc-400'
                  }`}
                >
                  {isDone && <span className="text-zinc-950 text-[10px] font-black leading-none">✓</span>}
                </span>
                <span
                  className={`text-sm leading-snug transition-colors ${
                    isDone ? 'text-zinc-500 line-through' : 'text-zinc-200 group-hover:text-white'
                  }`}
                >
                  {item.label}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
