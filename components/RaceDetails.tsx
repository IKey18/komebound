'use client';

import { useEffect, useMemo, useState } from 'react';
import { todayInJapan } from '@/lib/day';
import type { ContextItem } from '@/lib/race-data/context';
import { itemOn } from '@/lib/race-facts';
import RecordFact, { StateBadge } from './RecordFact';
import Icon from './ui/Icon';
import { link } from './ui/styles';

interface Props {
  /** raceDetails() on the day the page was built. */
  items: ContextItem[];
  pages: { label: string; url: string }[];
  builtOn: string;
}

/** These change from week to week and money or flights hang on them, so their state is marked. */
const MARKED = ['dates', 'registration', 'fee'];

/** The race's date, entry, fee, course and so on, straight from the race database. */
export default function RaceDetails({ items, pages, builtOn }: Props) {
  const [today, setToday] = useState(builtOn);
  useEffect(() => setToday(todayInJapan(new Date())), []);
  const shown = useMemo(() => items.map((item) => itemOn(item, today)), [items, today]);
  return (
    <div className="max-w-3xl">
      <dl className="border-b border-line">
        {shown.map((item) => {
          const marked = MARKED.includes(item.key);
          return (
            <div key={item.key} className="border-t border-line py-3 md:grid md:grid-cols-[13rem_minmax(0,1fr)] md:gap-x-6">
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
      {pages.length > 0 && (
        <p className="mt-3 flex flex-wrap gap-x-5 text-sm">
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
