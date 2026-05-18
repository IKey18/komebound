'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Briefing, HistoryEntry } from '@/lib/types';
import BriefingReport from '@/components/BriefingReport';
import LoadingScreen from '@/components/LoadingScreen';

function saveToHistory(id: string, briefing: Briefing) {
  try {
    const raw = localStorage.getItem('raceready_history');
    const history: HistoryEntry[] = raw ? JSON.parse(raw) : [];
    const entry: HistoryEntry = {
      id,
      raceName: briefing.raceName,
      sport: briefing.input?.sport ?? 'other',
      viewedAt: new Date().toISOString(),
    };
    const updated = [entry, ...history.filter((h) => h.id !== id)].slice(0, 5);
    localStorage.setItem('raceready_history', JSON.stringify(updated));
  } catch {}
}

interface BriefingClientProps {
  id: string;
}

export default function BriefingClient({ id }: BriefingClientProps) {
  const router = useRouter();
  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem(`briefing_${id}`);
    if (stored) {
      const b = JSON.parse(stored) as Briefing;
      setBriefing(b);
      saveToHistory(id, b);
      return;
    }

    setFetching(true);
    fetch(`/api/briefing/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.status === 'success') {
          setBriefing(data.briefing);
          saveToHistory(id, data.briefing);
        } else {
          setError('遠征プランが見つかりませんでした。再度生成してください。');
        }
      })
      .catch(() => setError('読み込みに失敗しました。'))
      .finally(() => setFetching(false));
  }, [id]);

  if (error) {
    return (
      <div className="text-center py-24">
        <p className="text-gray-400 dark:text-zinc-400 mb-6">{error}</p>
        <button
          onClick={() => router.push('/')}
          className="px-6 py-3 bg-green-600 dark:bg-lime-400 hover:bg-green-500 dark:hover:bg-lime-300 text-white dark:text-zinc-950 font-bold uppercase text-sm tracking-[0.18em] rounded-lg transition"
        >
          トップへ戻る
        </button>
      </div>
    );
  }

  if (!briefing || fetching) {
    return <LoadingScreen />;
  }

  return (
    <div className="relative">
      <button
        onClick={() => router.push('/')}
        className="no-print absolute top-0 right-0 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/70 dark:bg-zinc-900/70 backdrop-blur border border-gray-200 dark:border-zinc-800 hover:border-green-500/60 dark:hover:border-lime-400/60 text-[11px] uppercase tracking-[0.18em] text-gray-500 dark:text-zinc-400 hover:text-green-600 dark:hover:text-lime-300 font-semibold transition-all shadow-sm dark:shadow-none"
      >
        <span>+</span>
        <span>New Plan</span>
      </button>
      <BriefingReport briefing={briefing} briefingId={id} />
    </div>
  );
}
