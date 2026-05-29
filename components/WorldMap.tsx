'use client';

import dynamic from 'next/dynamic';
import { Race } from '@/lib/races';

// Leaflet requires window, so import only on the client
const WorldMapInner = dynamic(() => import('./WorldMapInner'), {
  ssr: false,
  loading: () => (
    <div className="h-[420px] sm:h-[520px] rounded-xl bg-zinc-900/60 border border-zinc-800 flex items-center justify-center">
      <div className="flex items-center gap-3 text-zinc-500 text-xs uppercase tracking-[0.18em] font-bold">
        <span className="inline-block w-3 h-3 rounded-full border-2 border-lime-400 border-t-transparent animate-spin" />
        <span>Loading world map…</span>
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
