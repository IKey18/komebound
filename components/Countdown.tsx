'use client';

import { useEffect, useState } from 'react';

interface Props {
  raceDate: string; // ISO date string YYYY-MM-DD or full ISO
}

function computeRemaining(target: number) {
  const diff = target - Date.now();
  if (diff <= 0) {
    return { past: true, days: 0, hours: 0, minutes: 0 };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  return { past: false, days, hours, minutes };
}

export default function Countdown({ raceDate }: Props) {
  const target = Date.parse(raceDate);
  const [r, setR] = useState(() => computeRemaining(target));

  useEffect(() => {
    if (Number.isNaN(target)) return;
    const t = setInterval(() => setR(computeRemaining(target)), 60_000);
    return () => clearInterval(t);
  }, [target]);

  if (Number.isNaN(target)) return null;

  if (r.past) {
    return (
      <div className="inline-flex items-center gap-3 px-4 py-2 rounded-md border border-zinc-700 bg-zinc-900/60">
        <span className="text-xs uppercase tracking-[0.2em] text-zinc-500 font-bold">Status</span>
        <span className="text-sm font-bold text-zinc-300">開催終了</span>
      </div>
    );
  }

  const Cell = ({ value, label }: { value: number; label: string }) => (
    <div className="flex flex-col items-center">
      <span className="text-2xl sm:text-3xl font-black tabular-nums bg-gradient-to-r from-cyan-300 to-lime-300 bg-clip-text text-transparent leading-none">
        {value}
      </span>
      <span className="text-[9px] uppercase tracking-[0.2em] text-zinc-500 font-bold mt-1">
        {label}
      </span>
    </div>
  );

  return (
    <div className="inline-flex items-center gap-4 sm:gap-5 px-4 py-2.5 rounded-md border border-lime-400/30 bg-lime-400/5 backdrop-blur">
      <span className="text-[10px] uppercase tracking-[0.22em] text-lime-300 font-bold whitespace-nowrap">
        Race Day in
      </span>
      <div className="flex items-baseline gap-3 sm:gap-4">
        <Cell value={r.days} label="Days" />
        <span className="text-zinc-700 text-xl">:</span>
        <Cell value={r.hours} label="Hrs" />
        <span className="text-zinc-700 text-xl">:</span>
        <Cell value={r.minutes} label="Min" />
      </div>
    </div>
  );
}
