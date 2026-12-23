import { memo } from 'react';
import Link from 'next/link';
import { Race } from '@/lib/races';
import { BADGE_LABELS } from '@/lib/race-filter';
import { placeLabel } from '@/lib/race-places';
import { RaceTravel, raceTravel, typicalRaceDate } from '@/lib/travel';
import { SPORT_LABELS } from '@/lib/types';
import Flag from './Flag';
import Icon, { SPORT_ICONS } from './ui/Icon';
import { raceDanger } from '@/lib/danger';
import { badge as badgeStyle, button } from './ui/styles';

const travelBySlug = new Map<string, RaceTravel>();

/** Kept after the first call: the time zone lookups made typing in the search box lag on phones. */
export function cachedTravel(race: Race): RaceTravel {
  let travel = travelBySlug.get(race.slug);
  if (!travel) {
    travel = raceTravel(race, typicalRaceDate(race));
    travelBySlug.set(race.slug, travel);
  }
  return travel;
}

/** Shared by the header line and every row, so the columns line up for comparison. */
export const ROW_COLUMNS =
  'md:grid md:grid-cols-[3.25rem_minmax(0,1fr)_8.5rem_10rem_8rem] md:gap-x-4';

export function offsetLabel(offset: number): string {
  return offset === 0 ? 'なし' : `${offset > 0 ? '+' : '−'}${Math.abs(offset)}時間`;
}

/** One race: name, place, month, sport and distance, then how far it is from Japan. */
function RaceRow({ race }: { race: Race }) {
  const travel = cachedTravel(race);
  const offset = travel.jetLag?.offsetHours;
  const badge = race.badge && BADGE_LABELS[race.badge];
  // Skipped where the name or the description already says it.
  const said = `${race.nameJa}${race.description ?? ''}`;
  const note = badge && !said.includes(badge) && !said.includes('World Marathon Majors') ? badge : undefined;
  const abroad = race.country !== 'Japan';
  const danger = raceDanger(race);

  return (
    <li
      className={`relative flex gap-x-4 border-t border-line py-4 transition-colors hover:bg-surface ${ROW_COLUMNS} md:-mx-3 md:px-3`}
    >
      <p className="w-12 shrink-0 text-sm font-bold leading-7 text-ink md:row-span-2 md:w-auto">
        <span className="font-display text-2xl leading-7 tabular-nums">{race.month}</span>月
      </p>

      <div className="min-w-0 flex-1 md:contents">
        <div className="min-w-0">
          <h3 className="font-display text-2xl font-bold leading-7 text-ink">
            {/* The whole row opens the race page; the buttons sit above this link. */}
            <Link
              href={`/races/${race.slug}`}
              className="scroll-mt-40 underline-offset-4 after:absolute after:inset-0 hover:underline"
            >
              {race.name}
            </Link>
          </h3>
          <p className="flex items-start gap-2 text-sm font-bold leading-7 text-ink">
            <Flag country={race.country} size={14} className="mt-[7px]" />
            <span className="text-balance">{placeLabel(race)}</span>
          </p>
          {danger && (
            <p className={`${badgeStyle('caution')} my-1`}>
              <Icon name="alert" size={12} />
              外務省 危険レベル{danger.level}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-x-4 text-sm leading-6 md:block md:leading-7">
          <p className="flex items-center gap-1.5 text-ink">
            <Icon name={SPORT_ICONS[race.sport]} size={16} />
            {SPORT_LABELS[race.sport]}
          </p>
          <p className="font-bold text-ink">{race.distance}</p>
        </div>

        <dl className="flex flex-wrap gap-x-4 text-sm leading-6 tabular-nums md:block md:leading-7">
          {abroad && offset !== undefined && (
            <div className="flex gap-1.5">
              <dt className="text-muted">時差</dt>
              <dd className="font-bold text-ink">{offsetLabel(offset)}</dd>
            </div>
          )}
          {abroad && travel.flightHours !== undefined && (
            <div className="flex gap-1.5">
              <dt className="text-muted">直行便換算</dt>
              <dd className="font-bold text-ink">約{travel.flightHours}時間</dd>
            </div>
          )}
          {!abroad && (
            <div>
              <dt className="sr-only">移動</dt>
              <dd className="text-muted">国内開催</dd>
            </div>
          )}
        </dl>

        <div className="relative z-10 mt-2 flex w-fit items-center gap-4 md:row-span-2 md:mt-0 md:w-auto md:flex-col md:items-stretch md:gap-1">
          {!danger && (
            <Link
              href={`/?race=${encodeURIComponent(race.name)}&sport=${race.sport}`}
              aria-label={`プランを作る：${race.name}`}
              className={`${button('secondary', 'sm')} !min-h-[44px] scroll-mt-40 md:!min-h-[40px]`}
            >
              プランを作る
            </Link>
          )}
          <a
            href={race.website}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`公式サイト：${race.name}（新しいタブで開く）`}
            className="inline-flex min-h-[44px] scroll-mt-40 items-center justify-center gap-1.5 px-1 text-sm font-bold text-ink underline-offset-4 hover:underline md:min-h-[32px]"
          >
            公式サイト
            <Icon name="external" size={14} />
          </a>
        </div>

        <p className="hidden text-sm leading-6 text-muted md:col-span-3 md:col-start-2 md:block md:text-pretty">
          {note && <span className="font-bold">{note}。</span>}
          {race.description}
        </p>
      </div>
    </li>
  );
}

export default memo(RaceRow);
