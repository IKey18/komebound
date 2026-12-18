'use client';

import { useCallback, useEffect, useState } from 'react';
import { Sport } from './types';

export interface ChecklistItem {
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
  // A new id: a tick on the old item meant "packed in checked baggage", which is not what this asks.
  { id: 'co2_rules', label: 'CO2カートリッジの可否を全便で確認（できなければ現地で購入）', category: 'task', sports: ['triathlon'] },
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
  { id: 'tube_tool', label: 'チューブ・タイヤレバー・携帯ポンプ・工具', category: 'pack', sports: ['triathlon'] },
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

export function checklistFor(sport: Sport): ChecklistItem[] {
  return ITEMS.filter((item) => !item.sports || item.sports.includes(sport));
}

/**
 * Ticked items of one plan, kept in this browser's localStorage under `checklist_<plan id>`.
 * Nothing is sent to the server, so people who open a shared link start with their own list.
 */
export function useChecklist(briefingId: string) {
  const key = `checklist_${briefingId}`;
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      setChecked(new Set(Array.isArray(stored) ? stored.filter((id) => typeof id === 'string') : []));
    } catch {
      // Blocked storage or broken data: start with an empty list.
    }
  }, [key]);

  const setItems = useCallback(
    (ids: string[], done: boolean) => {
      const next = new Set(checked);
      for (const id of ids) {
        if (done) next.add(id);
        else next.delete(id);
      }
      setChecked(next);
      try {
        localStorage.setItem(key, JSON.stringify([...next]));
        setSaved(true);
      } catch {
        setSaved(false);
      }
    },
    [checked, key],
  );

  return { checked, setItems, saved };
}
