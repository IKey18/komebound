import Link from 'next/link';
import { Race, SPORT_ICON, defaultDistance } from '@/lib/races';

interface Props {
  race: Race;
}

const SPORT_STRIPE: Record<string, string> = {
  triathlon: 'bg-cyan-400',
  marathon: 'bg-lime-400 dark:bg-lime-400',
  hyrox: 'bg-amber-400',
  ultramarathon: 'bg-violet-400',
  other: 'bg-gray-400 dark:bg-zinc-400',
};

export default function RaceCard({ race }: Props) {
  const briefingHref = `/?race=${encodeURIComponent(race.name)}&sport=${race.sport}`;
  const distance = race.distance ?? defaultDistance(race.sport);
  const stripeColor = SPORT_STRIPE[race.sport] || 'bg-gray-400 dark:bg-zinc-600';

  return (
    <article className="group relative bg-white dark:bg-zinc-900/60 backdrop-blur rounded-xl border border-gray-200 dark:border-zinc-800 hover:border-gray-400 dark:hover:border-zinc-600 shadow-sm dark:shadow-none overflow-hidden transition-all duration-300 flex flex-col">
      <div className={`h-1 ${stripeColor}`} />

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xl flex-shrink-0">{race.countryFlag}</span>
            <span className="text-[10px] uppercase tracking-[0.18em] font-bold text-gray-400 dark:text-zinc-400 truncate">
              {race.country}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {race.badge && (
              <span className="px-1.5 py-0.5 rounded bg-green-500/10 dark:bg-lime-400/15 border border-green-500/40 dark:border-lime-400/40 text-green-700 dark:text-lime-300 text-[9px] uppercase tracking-[0.16em] font-black">
                {race.badge}
              </span>
            )}
            <span className="text-sm opacity-70">{SPORT_ICON[race.sport]}</span>
          </div>
        </div>

        <h3 className="text-lg font-black tracking-tight text-gray-900 dark:text-white leading-tight mb-1 group-hover:text-green-600 dark:group-hover:text-lime-300 transition-colors">
          {race.name}
        </h3>
        <p className="text-xs text-gray-400 dark:text-zinc-500 mb-4">
          {race.city}
        </p>

        <dl className="grid grid-cols-2 gap-px bg-gray-100 dark:bg-zinc-800 rounded-md overflow-hidden mb-4">
          <div className="bg-gray-50 dark:bg-zinc-950/60 px-3 py-2">
            <dt className="text-[9px] uppercase tracking-[0.2em] text-gray-400 dark:text-zinc-500 font-bold mb-0.5">
              開催月
            </dt>
            <dd className="text-sm font-bold text-gray-900 dark:text-white">{race.monthLabel}</dd>
          </div>
          <div className="bg-gray-50 dark:bg-zinc-950/60 px-3 py-2">
            <dt className="text-[9px] uppercase tracking-[0.2em] text-gray-400 dark:text-zinc-500 font-bold mb-0.5">
              距離
            </dt>
            <dd className="text-sm font-bold text-gray-900 dark:text-white truncate" title={distance}>
              {distance}
            </dd>
          </div>
        </dl>

        <p className="text-xs text-gray-500 dark:text-zinc-400 leading-relaxed mb-5 flex-1">
          {race.description}
        </p>

        <div className="space-y-2">
          <Link
            href={briefingHref}
            className="block w-full text-center px-4 py-2.5 rounded-md bg-green-600 dark:bg-lime-400 hover:bg-green-500 dark:hover:bg-lime-300 text-white dark:text-zinc-950 text-xs uppercase tracking-[0.18em] font-black transition-all shadow-[0_4px_16px_-4px_rgba(22,163,74,0.4)] dark:shadow-[0_4px_16px_-4px_rgba(163,230,53,0.4)]"
          >
            遠征プランを作る →
          </Link>
          <a
            href={race.website}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center px-4 py-2 text-[11px] uppercase tracking-[0.18em] font-bold text-gray-400 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            公式サイト ↗
          </a>
        </div>
      </div>
    </article>
  );
}
