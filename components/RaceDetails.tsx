'use client';

import { useEffect, useState } from 'react';
import { todayInJapan } from '@/lib/day';
import type { ContextItem } from '@/lib/race-data/context';
import { DetailGroup, itemOn } from '@/lib/race-facts';
import RecordFact, { StateBadge } from './RecordFact';
import Icon from './ui/Icon';
import { link } from './ui/styles';

interface Props {
  /** raceDetails() on the day the page was built, or the plan was made. */
  groups: DetailGroup[];
  /** raceReference(): last time, for what this edition has not said yet. */
  reference?: { year: number; items: ContextItem[] };
  pages?: { label: string; url: string }[];
  builtOn: string;
  /** Where the block sits inside a chapter of the plan, its groups are one level further down. */
  heading?: 'h3' | 'h4';
}

/** These change from week to week and money or flights hang on them, so their state is marked. */
const MARKED = ['dates', 'registration', 'fee'];

/** The race's date, entry, check-in, course and so on, straight from the race database. */
export default function RaceDetails({ groups, reference, pages = [], builtOn, heading: Heading = 'h3' }: Props) {
  const [today, setToday] = useState(builtOn);
  useEffect(() => setToday(todayInJapan(new Date())), []);
  return (
    <div className="max-w-3xl space-y-8">
      {groups.map((group) => (
        <div key={group.id}>
          <Heading className="mb-2 text-base font-bold text-ink">{group.title}</Heading>
          <Facts items={group.items.map((item) => itemOn(item, today))} />
        </div>
      ))}
      {reference && (
        <div data-reference={reference.year}>
          <Heading className="text-base font-bold text-ink">{`前回（${reference.year}年）の内容：参考`}</Heading>
          <p className="mb-2 mt-1 text-sm leading-relaxed text-muted">
            次の大会ではまだ確認できていない項目です。時刻や場所は変わることがあるため、発表された案内で確かめてください。
          </p>
          <Facts items={reference.items} />
        </div>
      )}
      {pages.length > 0 && (
        <p className="flex flex-wrap gap-x-5 text-sm">
          {pages.map((page) => (
            <a
              key={page.url}
              href={page.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${link} inline-flex min-h-[44px] items-center gap-1.5`}
            >
              {page.label}
              <Icon name="external" size={14} />
            </a>
          ))}
        </p>
      )}
    </div>
  );
}

/** Also for the travel data's daily needs (components/PracticalInfo.tsx). */
export function Facts({ items }: { items: ContextItem[] }) {
  return (
    <dl className="border-b border-line">
      {items.map((item) => {
        const marked = MARKED.includes(item.key);
        return (
          <div key={item.key} className="break-inside-avoid border-t border-line py-3 md:grid md:grid-cols-[13rem_minmax(0,1fr)] md:gap-x-6">
            <dt className="flex flex-wrap items-center gap-2 self-start text-sm font-bold text-ink">
              {item.label}
              {marked && <StateBadge item={item} />}
            </dt>
            <dd className="mt-1 md:mt-0">
              <RecordFact item={item} quiet={!marked} />
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
