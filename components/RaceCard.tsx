import Link from 'next/link';
import { Race, SPORT_ICON, defaultDistance } from '@/lib/races';
import Flag from './Flag';
import { raceTravel, typicalRaceDate } from '@/lib/travel';

interface Props {
  race: Race;
}

const SPORT_STRIPE: Record<string, string> = {
  triathlon: 'bg-cyan-400',
  marathon: 'bg-lime-400',
  hyrox: 'bg-amber-400',
  ultramarathon: 'bg-violet-400',
  other: 'bg-zinc-400',
};

export default function RaceCard({ race }: Props) {
  const briefingHref = `/?race=${encodeURIComponent(race.name)}&sport=${race.sport}`;
  const distance = race.distance ?? defaultDistance(race.sport);
  const stripeColor = SPORT_STRIPE[race.sport] || 'bg-zinc-600';
  const travel = raceTravel(race, typicalRaceDate(race));
  const offset = travel.jetLag?.offsetHours;

  return (
    <article className="group relative bg-zinc-900/60 backdrop-blur rounded-xl border border-zinc-800 hover:border-zinc-600 overflow-hidden transition-all duration-300 flex flex-col">
      <div className={`h-1 ${stripeColor}`} />

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Flag country={race.country} size={14} />
            <span className="text-[10px] uppercase tracking-[0.18em] font-bold text-zinc-400 truncate">
              {race.country}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {race.badge && (
              <span className="px-1.5 py-0.5 rounded bg-lime-400/15 border border-lime-400/40 text-lime-300 text-[9px] uppercase tracking-[0.16em] font-black">
                {race.badge}
              </span>
            )}
            <span className="text-sm" aria-hidden>{SPORT_ICON[race.sport]}</span>
          </div>
        </div>

        <h3 className="text-lg font-black tracking-tight text-white leading-tight mb-1">
          {/* The whole title is the way into the race's detail page. */}
          <Link
            href={`/races/${race.slug}`}
            className="hover:text-lime-300 transition-colors focus-visible:text-lime-300"
          >
            {race.name}
          </Link>
        </h3>
        <p className="text-xs text-zinc-400 mb-1">{race.city}</p>
        {race.country !== 'Japan' && offset !== undefined && (
          <p className="text-[11px] text-zinc-400 mb-4 tabular-nums">
            時差 {offset === 0 ? 'なし' : `${offset > 0 ? '+' : '−'}${Math.abs(offset)}h`}
            {travel.flightHours !== undefined && <> · 直行便換算 約{travel.flightHours}h</>}
          </p>
        )}
        {(race.country === 'Japan' || offset === undefined) && <div className="mb-3" />}

        <dl className="grid grid-cols-2 gap-px bg-zinc-800 rounded-md overflow-hidden mb-4">
          <div className="bg-zinc-950/60 px-3 py-2">
            <dt className="text-[9px] uppercase tracking-[0.2em] text-zinc-400 font-bold mb-0.5">開催月</dt>
            <dd className="text-sm font-bold text-white">{race.monthLabel}</dd>
          </div>
          <div className="bg-zinc-950/60 px-3 py-2">
            <dt className="text-[9px] uppercase tracking-[0.2em] text-zinc-400 font-bold mb-0.5">距離</dt>
            <dd className="text-sm font-bold text-white truncate" title={distance}>
              {distance}
            </dd>
          </div>
        </dl>

        <p className="text-xs text-zinc-400 leading-relaxed mb-5 flex-1">{race.description}</p>

        <div className="space-y-2">
          <Link
            href={briefingHref}
            className="block w-full text-center px-4 py-2.5 rounded-md bg-lime-400 hover:bg-lime-300 text-zinc-950 text-xs uppercase tracking-[0.18em] font-black transition-all shadow-[0_4px_16px_-4px_rgba(163,230,53,0.4)]"
          >
            遠征プランを作る →
          </Link>
          <a
            href={race.website}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center px-4 py-2 text-[11px] uppercase tracking-[0.18em] font-bold text-zinc-400 hover:text-white transition-colors"
          >
            公式サイト ↗
          </a>
        </div>
      </div>
    </article>
  );
}
