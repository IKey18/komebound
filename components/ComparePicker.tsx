'use client';

import { useState } from 'react';
import RaceCombobox from './RaceCombobox';
import { button, label } from './ui/styles';

interface Props {
  /** Race names to start with. */
  a?: string;
  b?: string;
}

/**
 * A plain GET form: the page works out which races the names mean and says so when it cannot.
 * The hidden fields send the slug of a race that was picked, for a short address to share.
 */
export default function ComparePicker({ a = '', b = '' }: Props) {
  const [names, setNames] = useState({ a, b });
  const [slugs, setSlugs] = useState<{ a?: string; b?: string }>({});
  const both = Boolean(a && b);

  return (
    <form action="/compare" className="grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
      {(['a', 'b'] as const).map((side, i) => (
        <div key={side}>
          <label htmlFor={`race-${side}`} className={label}>
            {i + 1}つ目の大会
          </label>
          <RaceCombobox
            id={`race-${side}`}
            value={names[side]}
            onText={(text) => {
              setNames((n) => ({ ...n, [side]: text }));
              setSlugs((s) => ({ ...s, [side]: undefined }));
            }}
            onPick={(race) => {
              setNames((n) => ({ ...n, [side]: race.name }));
              setSlugs((s) => ({ ...s, [side]: race.slug }));
            }}
          />
          <input type="hidden" name={side} value={slugs[side] ?? names[side]} />
        </div>
      ))}
      <button type="submit" className={`${button(both ? 'secondary' : 'primary')} min-h-[48px]`}>
        比べる
      </button>
    </form>
  );
}
