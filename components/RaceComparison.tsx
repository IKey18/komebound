import Link from 'next/link';
import { raceDanger } from '@/lib/danger';
import { CONDITION_KEYS } from '@/lib/race-facts';
import type { Cell, CompareGroup, CompareSide } from '@/lib/race-compare';
import DangerNotice from './DangerNotice';
import Flag from './Flag';
import RecordFact, { StateBadge } from './RecordFact';
import SectionHeading from './SectionHeading';
import Icon from './ui/Icon';
import { button, link } from './ui/styles';

interface Props {
  sides: [CompareSide, CompareSide];
  groups: CompareGroup[];
}

/** Someone may be kept from starting, or lose money, over these: their state is marked. */
const MARKED: string[] = ['dates', 'registration', 'fee', ...CONDITION_KEYS];

/** The label takes a line of its own on phones, so that both races keep half the width. */
const COLUMNS = 'grid grid-cols-2 gap-x-4 md:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1fr)] md:gap-x-8';

/** Two races side by side (lib/race-compare.ts). Rendered on each visit, so every state is today's. */
export default function RaceComparison({ sides, groups }: Props) {
  const races = sides.map((side) => side.race);
  return (
    <div className="mt-10">
      {/* Below the site header, so it is always clear which column is which. */}
      <div className={`${COLUMNS} sticky top-[61px] z-20 -mx-5 border-b border-ink bg-paper px-5 py-3 md:mx-0 md:px-0`}>
        {races.map((race, i) => (
          <h2 key={race.slug} className={`min-w-0 ${i === 0 ? 'md:col-start-2' : ''}`}>
            <Link href={`/races/${race.slug}`} className="flex items-start gap-2 underline-offset-4 hover:underline">
              <Flag country={race.country} size={14} className="mt-1" />
              <span className="min-w-0 break-words font-display text-lg font-bold leading-tight text-ink sm:text-2xl">{race.name}</span>
            </Link>
          </h2>
        ))}
      </div>

      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">
        「確認できていません」は、不要・該当なしという意味ではありません。入国条件は、日本の普通旅券で日本から行く場合です。時差は例年の開催時期の値、直行便換算は成田からの距離で計算した目安です。申し込む前に公式サイトで確かめてください。
      </p>

      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`compare-${group.id}`} className="mt-12">
          <SectionHeading id={`compare-${group.id}`} title={group.title} />
          <div className={group.rows.length > 0 ? 'mb-3 border-b border-line' : ''}>
            {group.rows.map((row) => (
              <div key={row.key} data-row={row.key} className={`${COLUMNS} border-t border-line py-4`}>
                <h3 className="col-span-2 mb-2 text-sm font-bold text-muted md:col-span-1 md:mb-0 md:text-ink">{row.label}</h3>
                {row.cells.map((cell, i) => (
                  <div key={races[i].slug} className="min-w-0 break-words">
                    <span className="sr-only">{races[i].name}：</span>
                    <CellView cell={cell} marked={MARKED.includes(row.key)} />
                  </div>
                ))}
              </div>
            ))}
          </div>
          {group.unchecked.length > 0 && (
            <p className="text-sm leading-relaxed text-muted">まだ確認できていない項目：{group.unchecked.join('、')}</p>
          )}
        </section>
      ))}

      <section aria-label="次に進む" className={`${COLUMNS} mt-12`}>
        {races.map((race, i) => {
          const danger = raceDanger(race);
          return (
            <div key={race.slug} className={`min-w-0 space-y-2 ${i === 0 ? 'md:col-start-2' : ''}`}>
              <p className="break-words font-display text-lg font-bold leading-tight text-ink">{race.name}</p>
              {danger ? (
                <DangerNotice danger={danger} />
              ) : (
                <Link
                  href={`/?race=${encodeURIComponent(race.name)}&sport=${race.sport}`}
                  aria-label={`プランを作る：${race.name}`}
                  className={button('secondary')}
                >
                  プランを作る
                </Link>
              )}
              <p>
                <a
                  href={race.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`公式サイト：${race.name}（新しいタブで開く）`}
                  className={`${link} inline-flex min-h-[44px] items-center gap-1.5 text-sm`}
                >
                  公式サイト
                  <Icon name="external" size={14} />
                </a>
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
}

function CellView({ cell, marked }: { cell: Cell; marked: boolean }) {
  if (cell.kind === 'unknown') return <p className="text-sm leading-relaxed text-muted">確認できていません</p>;
  if (cell.kind === 'na') return <p className="text-sm leading-relaxed text-muted">この大会には当てはまりません</p>;
  if (cell.kind === 'item') {
    return (
      <>
        {marked && (
          <p className="mb-1">
            <StateBadge item={cell.item} />
          </p>
        )}
        <RecordFact item={cell.item} small quiet={!marked} />
      </>
    );
  }
  return (
    <>
      <p className="text-sm font-bold leading-relaxed text-ink">{cell.text}</p>
      {cell.note && (
        <p className={`text-sm leading-relaxed ${cell.caution ? 'font-bold text-caution' : 'text-muted'}`}>{cell.note}</p>
      )}
      {cell.link && (
        <a
          href={cell.link.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${link} inline-flex min-h-[32px] items-center gap-1 text-sm`}
        >
          {cell.link.label}
          <Icon name="external" size={12} />
        </a>
      )}
    </>
  );
}
