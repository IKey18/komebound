'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { matchesText } from '@/lib/race-filter';
import { placeLabel } from '@/lib/race-places';
import { ACTIVE_RACES, Race } from '@/lib/races';
import Flag from './Flag';
import Icon, { SPORT_ICONS } from './ui/Icon';
import { field } from './ui/styles';

interface Props {
  id: string;
  value: string;
  onText: (text: string) => void;
  onPick: (race: Race) => void;
  /** Whether suggestions are open, for forms that hold back a message until then. */
  onSuggesting?: (open: boolean) => void;
  /** A link to the whole directory below the suggestions. */
  allRaces?: boolean;
}

/** A race name with suggestions from the directory. Free text is allowed; the form decides. */
export default function RaceCombobox({ id, value, onText, onPick, onSuggesting, allRaces }: Props) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const suggestions = open && value.trim() ? ACTIVE_RACES.filter((r) => matchesText(r, value)).slice(0, 6) : [];
  const suggesting = suggestions.length > 0;
  useEffect(() => onSuggesting?.(suggesting), [onSuggesting, suggesting]);

  const pick = (race: Race) => {
    onPick(race);
    setOpen(false);
    setActive(-1);
  };

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <input
        id={id}
        type="text"
        required
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={suggesting}
        aria-controls={listId}
        aria-activedescendant={suggesting && active >= 0 ? `${listId}-${active}` : undefined}
        placeholder="大会名・開催地"
        className={field}
        value={value}
        onChange={(e) => {
          onText(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!suggesting) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((i) => Math.min(i + 1, suggestions.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, -1));
          } else if (e.key === 'Enter' && active >= 0) {
            e.preventDefault();
            pick(suggestions[active]);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
      />

      {suggesting && (
        <div className="absolute left-0 right-0 z-30 mt-1 max-h-72 overflow-auto rounded-lg border border-control bg-surface shadow-overlay">
          <ul id={listId} role="listbox" aria-label="大会の候補">
            {suggestions.map((r, i) => (
              <li
                key={r.slug}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={active === i}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault() /* keep focus in the field */}
                onClick={() => pick(r)}
                className={
                  'flex cursor-pointer items-center gap-3 px-3 py-2.5 text-left ' +
                  (active === i ? 'bg-sunken' : 'hover:bg-sunken')
                }
              >
                <Flag country={r.country} size={14} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink">{r.name}</span>
                  <span className="block text-xs text-muted">
                    {placeLabel(r)} / {r.month}月
                  </span>
                </span>
                <Icon name={SPORT_ICONS[r.sport]} />
              </li>
            ))}
          </ul>
          {allRaces && (
            <Link
              href="/races"
              className="flex min-h-[44px] items-center justify-between border-t border-line px-3 text-sm font-bold text-ink hover:bg-sunken"
            >
              大会一覧をすべて見る
              <Icon name="arrowRight" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
