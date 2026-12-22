'use client';

import { useEffect, useMemo, useState } from 'react';
import { todayInJapan } from '@/lib/day';
import type { ContextItem } from '@/lib/race-data/context';
import { itemOn } from '@/lib/race-facts';
import { ConditionList } from './RecordFact';

interface Props {
  /** startConditions() on the day the page was built. */
  items: ContextItem[];
  builtOn: string;
  officialUrl?: string;
}

/**
 * The race page is built once and served for weeks, so how old each fact is gets worked out
 * again in the browser: what was confirmed at build time may need another look by now.
 */
export default function RaceConditions({ items, builtOn, officialUrl }: Props) {
  const [today, setToday] = useState(builtOn);
  useEffect(() => setToday(todayInJapan(new Date())), []);
  const shown = useMemo(() => items.map((item) => itemOn(item, today)), [items, today]);
  return <ConditionList items={shown} officialUrl={officialUrl} />;
}
