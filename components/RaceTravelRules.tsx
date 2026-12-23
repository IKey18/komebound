'use client';

import { useEffect, useState } from 'react';
import { todayInJapan } from '@/lib/day';
import type { RaceTravel } from '@/lib/travel';
import type { TravelRecord } from '@/lib/travel-data/context';
import { entryView, travelRecordOn } from '@/lib/travel-facts';
import PracticalInfo from './PracticalInfo';
import TravelEssentials from './TravelEssentials';
import TravelRules from './TravelRules';

/** A race page is built once and served for weeks: what has grown old is worked out in the browser. */

interface Built {
  builtOn: string;
  /** Next race day, when it is known. */
  raceDay?: string;
}

function useToday(builtOn: string): string {
  const [today, setToday] = useState(builtOn);
  useEffect(() => setToday(todayInJapan(new Date())), []);
  return today;
}

export default function RaceTravelRules({ record, builtOn, raceDay }: Built & { record: TravelRecord }) {
  return <TravelRules record={record} today={useToday(builtOn)} tripDay={raceDay} />;
}

export function RacePracticalInfo({ record, builtOn }: Built & { record: TravelRecord }) {
  return <PracticalInfo record={record} today={useToday(builtOn)} />;
}

interface EssentialsProps extends Built {
  travel: RaceTravel;
  record?: TravelRecord;
}

export function RaceTravelEssentials({ travel, record, builtOn, raceDay }: EssentialsProps) {
  const today = useToday(builtOn);
  return (
    <TravelEssentials
      travel={travel}
      whenLabel={`${travel.race.month}月の開催時期`}
      entry={record && entryView(travelRecordOn(record, today, raceDay))}
      details={record && !record.ownCountry ? '#rules-heading' : undefined}
    />
  );
}
