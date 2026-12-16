'use client';

import dynamic from 'next/dynamic';
import { Race } from '@/lib/races';

// Leaflet requires window, so import only on the client
const WorldMapInner = dynamic(() => import('./WorldMapInner'), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] sm:h-[520px] rounded-lg bg-surface border border-line flex items-center justify-center">
      <div className="flex items-center gap-3 text-muted text-xs font-bold">
        <span className="inline-block w-3 h-3 rounded-full border-2 border-ink border-t-transparent animate-spin" />
        <span>地図を読み込んでいます…</span>
      </div>
    </div>
  ),
});

interface Props {
  races: Race[];
}

export default function WorldMap({ races }: Props) {
  return <WorldMapInner races={races} />;
}
