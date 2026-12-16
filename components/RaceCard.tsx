import Link from 'next/link';
import { Race, defaultDistance } from '@/lib/races';
import Flag from './Flag';
import { raceTravel, typicalRaceDate } from '@/lib/travel';
import Icon, { SPORT_ICONS } from './ui/Icon';
import { badge, button, card } from './ui/styles';

interface Props {
  race: Race;
}

export default function RaceCard({ race }: Props) {
  const briefingHref = `/?race=${encodeURIComponent(race.name)}&sport=${race.sport}`;
  const distance = race.distance ?? defaultDistance(race.sport);
  const travel = raceTravel(race, typicalRaceDate(race));
  const offset = travel.jetLag?.offsetHours;

  return (
    <article className={`${card} flex h-full flex-col`}>
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Flag country={race.country} size={14} />
            <span className="text-xs font-bold text-muted truncate">
              {race.country}
            </span>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {race.badge && (
              <span className={badge('neutral')}>
                {race.badge}
              </span>
            )}
            <Icon name={SPORT_ICONS[race.sport]} size={20} />
          </div>
        </div>

        <h3 className="font-display text-2xl font-bold leading-tight text-ink mb-1">
          {/* The whole title is the way into the race's detail page. */}
          <Link
            href={`/races/${race.slug}`}
            className="underline-offset-4 hover:underline"
          >
            {race.name}
          </Link>
        </h3>
        <p className="text-xs text-muted mb-1">{race.city}</p>
        {race.country !== 'Japan' && offset !== undefined && (
          <p className="text-xs text-muted mb-4 tabular-nums">
            時差 {offset === 0 ? 'なし' : `${offset > 0 ? '+' : '−'}${Math.abs(offset)}h`}
            {travel.flightHours !== undefined && <> · 直行便換算 約{travel.flightHours}h</>}
          </p>
        )}
        {(race.country === 'Japan' || offset === undefined) && <div className="mb-3" />}

        <dl className="mb-4 grid grid-cols-2 gap-4 border-y border-line py-3">
          <div>
            <dt className="text-xs text-muted font-bold mb-0.5">開催月</dt>
            <dd className="text-sm font-bold text-ink">{race.month}月</dd>
          </div>
          <div>
            <dt className="text-xs text-muted font-bold mb-0.5">距離</dt>
            <dd className="text-sm font-bold text-ink truncate" title={distance}>
              {distance}
            </dd>
          </div>
        </dl>

        <p className="text-sm text-muted leading-relaxed mb-5 flex-1">{race.description}</p>

        <div className="space-y-2">
          <Link
            href={briefingHref}
            className={`${button('secondary')} w-full`}
          >
            遠征プランを作る
          </Link>
          <a
            href={race.website}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[40px] w-full items-center justify-center gap-1.5 text-sm font-bold text-ink underline-offset-4 hover:underline"
          >
            公式サイト
            <Icon name="external" size={14} />
          </a>
        </div>
      </div>
    </article>
  );
}
