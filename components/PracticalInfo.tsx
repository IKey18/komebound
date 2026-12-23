import type { TravelRecord } from '@/lib/travel-data/context';
import { travelRecordOn } from '@/lib/travel-facts';
import { Facts } from './RaceDetails';

/** Transport, money, phone, water: only what has been checked. Prices and shops are left out on purpose. */
export default function PracticalInfo({ record, today }: { record: TravelRecord; today: string }) {
  return (
    <div className="max-w-3xl">
      <Facts items={travelRecordOn(record, today).practical ?? []} />
    </div>
  );
}
