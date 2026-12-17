import Image from 'next/image';
import Link from 'next/link';
import { countryInfo } from '@/lib/countries';
import { Photo, photoUrl } from '@/lib/photos';
import { Race } from '@/lib/races';
import { raceTravel, typicalRaceDate } from '@/lib/travel';
import { SPORT_LABELS } from '@/lib/types';
import Icon, { SPORT_ICONS } from './ui/Icon';

interface Props {
  race: Race;
  photo: Photo;
  /** The first item: a larger photo on every screen size. */
  lead?: boolean;
}

/** A race shown by its host city. On phones all but the lead collapse to a row. */
export default function RaceFeature({ race, photo, lead = false }: Props) {
  const travel = raceTravel(race, typicalRaceDate(race));
  const offset = travel.jetLag?.offsetHours;
  const facts = [
    offset === undefined
      ? null
      : offset === 0
        ? '時差なし'
        : `時差 ${offset > 0 ? '+' : '−'}${Math.abs(offset)}時間`,
    travel.flightHours !== undefined && race.country !== 'Japan' ? `直行便換算 約${travel.flightHours}時間` : null,
  ].filter(Boolean);

  return (
    <Link
      href={`/races/${race.slug}`}
      className={`group flex h-full gap-4 ${lead ? 'flex-col' : 'sm:flex-col'} sm:gap-3`}
    >
      <div
        className={
          'relative shrink-0 overflow-hidden rounded-lg bg-sunken ' +
          (lead
            ? 'aspect-[3/2] w-full lg:aspect-auto lg:min-h-[320px] lg:flex-1'
            : 'h-24 w-28 sm:aspect-[3/2] sm:h-auto sm:w-full')
        }
      >
        <Image
          src={photoUrl(photo, lead ? 1600 : 900)}
          alt={photo.place}
          fill
          sizes={
            lead
              ? '(min-width: 1152px) 740px, 100vw'
              : '(min-width: 1152px) 360px, (min-width: 640px) 50vw, 112px'
          }
          className="object-cover"
        />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-muted">
          {countryInfo(race.country)?.nameJa ?? race.country} / {race.city}
        </p>
        <h3
          className={
            'font-display font-bold leading-tight text-ink underline-offset-4 group-hover:underline ' +
            (lead ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl')
          }
        >
          {race.name}
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm font-bold text-ink">
          <span>{race.month}月</span>
          <span className="inline-flex items-center gap-1.5">
            <Icon name={SPORT_ICONS[race.sport]} size={16} />
            {SPORT_LABELS[race.sport]}
          </span>
        </p>
        {facts.length > 0 && (
          <p className={`mt-0.5 text-sm tabular-nums text-muted ${lead ? '' : 'hidden sm:block'}`}>{facts.join('・')}</p>
        )}
      </div>
    </Link>
  );
}
