'use client';

import { MouseEvent, useEffect, useState } from 'react';
import Icon, { IconName } from './ui/Icon';
import Sheet from './ui/Sheet';

export interface NavGroup {
  id: string;
  label: string;
  icon: IconName;
  items: { id: string; label: string }[];
}

/** Scrolls without adding a history entry, so "back" still leaves the plan. */
function jump(e: MouseEvent, id: string) {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  const target = document.getElementById(id);
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView();
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
}

/** The group under a line a quarter of the way down the window. */
function useCurrentGroup(groups: NavGroup[]): string {
  const ids = groups.map((g) => g.id).join(',');
  const [current, setCurrent] = useState(groups[0].id);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setCurrent(hit.target.id);
      },
      { rootMargin: '-25% 0px -74% 0px' },
    );
    for (const id of ids.split(',')) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);
  return current;
}

/** Phones and tablets: one tab per group, always under the header, plus the full contents. */
export function PlanTabs({ groups }: { groups: NavGroup[] }) {
  const current = useCurrentGroup(groups);
  const [open, setOpen] = useState(false);

  return (
    <>
      <nav
        aria-label="プランの項目"
        className="no-print sticky top-[61px] z-30 -mx-5 flex border-b border-line bg-paper px-3 lg:hidden"
      >
        {groups.map((g) => (
          <a
            key={g.id}
            href={`#${g.id}`}
            onClick={(e) => jump(e, g.id)}
            aria-current={current === g.id ? 'true' : undefined}
            className={
              'flex min-h-[48px] flex-1 items-center justify-center border-b-2 text-sm font-bold text-ink ' +
              (current === g.id ? 'border-ink bg-lime-soft' : 'border-transparent')
            }
          >
            {g.label}
          </a>
        ))}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="目次をすべて見る"
          className="flex min-h-[48px] w-12 items-center justify-center text-ink"
        >
          <Icon name="menu" size={20} />
        </button>
      </nav>

      {open && (
        <Sheet title="目次" onClose={() => setOpen(false)}>
          {(close) => (
            <Contents
              groups={groups}
              current={current}
              onPick={(e, id) => {
                e.preventDefault();
                close();
                // The sheet gives focus back to its button as it closes; move on after that.
                setTimeout(() => jump(e, id));
              }}
            />
          )}
        </Sheet>
      )}
    </>
  );
}

/** Desktop: the same contents, kept beside the plan. */
export function PlanSidebar({ groups }: { groups: NavGroup[] }) {
  const current = useCurrentGroup(groups);
  return (
    <aside className="no-print hidden lg:block">
      <nav aria-label="目次" className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto">
        <Contents groups={groups} current={current} onPick={jump} />
      </nav>
    </aside>
  );
}

interface ContentsProps {
  groups: NavGroup[];
  current: string;
  onPick: (e: MouseEvent, id: string) => void;
}

function Contents({ groups, current, onPick }: ContentsProps) {
  return (
    <ul className="space-y-2">
      {groups.map((g) => (
        <li key={g.id}>
          <a
            href={`#${g.id}`}
            onClick={(e) => onPick(e, g.id)}
            aria-current={current === g.id ? 'true' : undefined}
            className={
              'flex min-h-[44px] items-center gap-2.5 rounded-md px-3 text-base font-bold text-ink lg:min-h-[36px] lg:text-sm ' +
              (current === g.id ? 'bg-lime' : 'hover:bg-sunken')
            }
          >
            <Icon name={g.icon} />
            {g.label}
          </a>
          <ul className="ml-5 border-l border-line">
            {g.items.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onClick={(e) => onPick(e, item.id)}
                  className="flex min-h-[40px] items-center pl-4 text-sm text-ink underline-offset-4 hover:underline lg:min-h-[28px]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
