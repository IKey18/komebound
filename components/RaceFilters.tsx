'use client';

import { ReactNode } from 'react';
import { countOptions, RaceQuery, Region, REGIONS } from '@/lib/race-filter';
import { Sport, SPORT_LABELS } from '@/lib/types';
import { checkbox, toggle } from './ui/styles';

const SPORTS: Sport[] = ['triathlon', 'marathon', 'hyrox', 'ultramarathon'];
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

function toggled<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

interface Props {
  query: RaceQuery;
  onChange: (next: RaceQuery) => void;
}

/** Sport, region and month. Each option shows how many races it would give right now. */
export default function RaceFilters({ query, onChange }: Props) {
  const counts = countOptions(query);

  return (
    <div className="space-y-6">
      <Group legend="種目">
        {SPORTS.map((s) => (
          <Option
            key={s}
            label={SPORT_LABELS[s]}
            count={counts.sports[s] ?? 0}
            checked={query.sports.includes(s)}
            onToggle={() => onChange({ ...query, sports: toggled(query.sports, s) })}
          />
        ))}
      </Group>

      <Group legend="地域">
        {(Object.keys(REGIONS) as Region[]).map((r) => (
          <Option
            key={r}
            label={REGIONS[r]}
            count={counts.regions[r] ?? 0}
            checked={query.regions.includes(r)}
            onToggle={() => onChange({ ...query, regions: toggled(query.regions, r) })}
          />
        ))}
      </Group>

      <Group legend="開催月">
        <div className="mt-1 grid grid-cols-4 gap-1.5 lg:grid-cols-3">
          {MONTHS.map((m) => {
            const active = query.months.includes(m);
            const count = counts.months[m] ?? 0;
            return (
              <button
                type="button"
                key={m}
                aria-pressed={active}
                aria-label={`${m}月（${count}大会）`}
                disabled={count === 0 && !active}
                onClick={() =>
                  onChange({ ...query, months: toggled(query.months, m).sort((a, b) => a - b) })
                }
                className={`${toggle(active)} min-h-[44px] justify-center !px-1 lg:min-h-[36px]`}
              >
                {m}月
              </button>
            );
          })}
        </div>
      </Group>
    </div>
  );
}

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-bold text-ink">{legend}</legend>
      {children}
    </fieldset>
  );
}

interface OptionProps {
  label: string;
  count: number;
  checked: boolean;
  onToggle: () => void;
}

function Option({ label, count, checked, onToggle }: OptionProps) {
  const empty = count === 0 && !checked;
  return (
    <label
      className={
        'flex min-h-[44px] items-center gap-3 text-sm lg:min-h-[32px] ' +
        (empty ? 'cursor-not-allowed text-muted' : 'cursor-pointer text-ink')
      }
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={empty}
        onChange={onToggle}
        className={`${checkbox} disabled:cursor-not-allowed disabled:border-line`}
      />
      <span className={checked ? 'font-bold' : ''}>{label}</span>
      <span className="ml-auto tabular-nums text-muted">
        {count}
        <span className="sr-only">大会</span>
      </span>
    </label>
  );
}
