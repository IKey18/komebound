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
    return <p className="text-sm font-bold">開催終了</p>;
  }

  const Cell = ({ value, label }: { value: number; label: string }) => (
    <div className="flex items-baseline gap-1">
      <span className="font-display text-3xl font-bold leading-none tabular-nums">{value}</span>
      <span className="text-xs font-bold">{label}</span>
    </div>
  );

  return (
    <div className="inline-flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <span className="text-sm font-bold">レースまで</span>
      <div className="flex items-baseline gap-3">
        <Cell value={r.days} label="日" />
        <Cell value={r.hours} label="時間" />
        <Cell value={r.minutes} label="分" />
      </div>
    </div>
  );
}
