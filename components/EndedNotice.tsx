import Link from 'next/link';
import { placeLabel } from '@/lib/race-places';
import { EndedRace, RACES } from '@/lib/races';
import Icon from './ui/Icon';
import { button, link } from './ui/styles';

/** In place of the plan button on the page of a race that is no longer held. */
export default function EndedNotice({ ended }: { ended: EndedRace }) {
  const successor = RACES.find((race) => race.slug === ended.successor);
  return (
    <div className="mt-6">
      <div role="note" className="flex items-start gap-3 rounded-lg bg-caution-soft p-4">
        <Icon name="alert" size={20} className="mt-0.5 text-caution" />
        <div className="min-w-0">
          <p className="text-base font-bold text-caution">この大会は開催を終了しています</p>
          <p className="mt-1 text-sm leading-relaxed text-ink">{ended.note}</p>
          <a
            href={ended.source}
            target="_blank"
            rel="noopener noreferrer"
            className={`${link} mt-1 inline-flex min-h-[40px] items-center gap-1.5 text-sm`}
          >
            情報元を見る
            <Icon name="external" size={14} />
          </a>
        </div>
      </div>
      <Link href={successor ? `/races/${successor.slug}` : '/races'} className={`${button('primary', 'lg')} mt-5`}>
        {successor ? `${successor.nameJa}（${placeLabel(successor)}）を見る` : 'ほかの大会を探す'}
        <Icon name="arrowRight" size={20} />
      </Link>
    </div>
  );
}
