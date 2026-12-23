'use client';

import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ACTIVE_RACES, Race, RACES } from '@/lib/races';
import {
  activeFilters,
  EMPTY_QUERY,
  endedMatches,
  matchesText,
  PAGE_SIZE,
  parseQuery,
  RaceQuery,
  relaxations,
  searchRaces,
  Sort,
  SORTS,
  toQueryString,
} from '@/lib/race-filter';
import RaceFilters from './RaceFilters';
import RaceRow, { cachedTravel, ROW_COLUMNS } from './RaceRow';
import { rememberRaceQuery } from './RacesLink';
import WorldMap from './WorldMap';
import Icon from './ui/Icon';
import Sheet from './ui/Sheet';
import { button, field, link, toggle } from './ui/styles';

const SEARCH_ID = 'race-search';

const flightHours = (race: Race) => cachedTravel(race).flightHours ?? Infinity;

/** The directory with its conditions read from the URL, so "back" and shared links keep them. */
export default function RaceList() {
  const params = useSearchParams();
  const [early] = useState(earlyTyping);
  return <RaceBrowser initial={parseQuery(params)} urlKey={params.toString()} early={early} />;
}

interface EarlyTyping {
  text: string;
  focused: boolean;
}

/**
 * On a slow device people type into the prerendered list before this one takes its place, and
 * its search box is thrown away with it. Read while that box is still on the page.
 */
function earlyTyping(): EarlyTyping | undefined {
  if (typeof document === 'undefined') return undefined;
  const box = document.getElementById(SEARCH_ID);
  if (!(box instanceof HTMLInputElement)) return undefined;
  return { text: box.value, focused: document.activeElement === box };
}

interface Props {
  initial?: RaceQuery;
  urlKey?: string;
  early?: EarlyTyping;
}

/** Without props this is also the prerendered version: every race, no conditions. */
export function RaceBrowser({ initial = EMPTY_QUERY, urlKey = '', early }: Props) {
  const [query, setQuery] = useState(early?.text ? { ...initial, q: early.text } : initial);
  const searchRef = useRef<HTMLInputElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const resultsRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const firstNewRow = useRef<number | undefined>(undefined);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const written = useRef(toQueryString(initial));

  const keepFocus = early?.focused;
  useLayoutEffect(() => {
    if (keepFocus) searchRef.current?.focus({ preventScroll: true });
  }, [keepFocus]);

  // State → URL. Typing is debounced: Safari rejects too many history calls.
  const queryString = toQueryString(query);
  useEffect(() => {
    rememberRaceQuery(queryString);
    if (queryString === written.current) return;
    const write = () => {
      written.current = queryString;
      window.history.replaceState(null, '', queryString ? `/races?${queryString}` : '/races');
    };
    const typing = parseQuery(new URLSearchParams(written.current)).q !== query.q.trim();
    if (!typing) return write();
    const timer = setTimeout(write, 250);
    // A later replaceState would cancel a navigation that has started, so write before it.
    // Links only: a write during a checkbox's click can make React miss the change.
    const flush = (e: MouseEvent) => {
      if (!(e.target as Element).closest('a')) return;
      clearTimeout(timer);
      if (queryString !== written.current) write();
    };
    document.addEventListener('click', flush, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('click', flush, true);
    };
  }, [queryString, query.q]);

  // URL → state, when something else changed it (the header link, a browser button). Reads
  // the address bar because `urlKey` can lag behind our own writes.
  useEffect(() => {
    const current = parseQuery(new URLSearchParams(window.location.search));
    const currentString = toQueryString(current);
    if (currentString !== written.current) {
      written.current = currentString;
      setQuery(current);
    }
  }, [urlKey]);

  // The list may render a moment later than the input, so typing never waits for it.
  const settled = useDeferredValue(query);
  const races = useMemo(() => searchRaces(settled, new Date(), flightHours), [settled]);
  // How many rows to draw, for these conditions; new conditions start from the top again.
  const settledKey = toQueryString(settled);
  const [more, setMore] = useState({ key: '', count: PAGE_SIZE });
  const limit = more.key === settledKey ? more.count : PAGE_SIZE;
  const rows = useMemo(
    () => races.slice(0, limit).map((race) => <RaceRow key={race.slug} race={race} />),
    [races, limit],
  );
  const showMore = () => {
    firstNewRow.current = limit;
    setMore({ key: settledKey, count: limit + PAGE_SIZE });
  };
  // Keyboard focus goes on to the first of the rows just added.
  useEffect(() => {
    if (firstNewRow.current === undefined) return;
    listRef.current?.children[firstNewRow.current]?.querySelector('a')?.focus();
    firstNewRow.current = undefined;
  }, [limit]);
  const chips = activeFilters(query);
  const filterCount = query.sports.length + query.regions.length + query.months.length;

  /** Change conditions; if the top of the results has scrolled away, go back to it. */
  const change = (next: RaceQuery) => {
    setQuery(next);
    const results = resultsRef.current;
    if (results && results.getBoundingClientRect().top < 0) results.scrollIntoView();
  };
  /** For buttons that disappear when pressed: keep keyboard focus at the results. */
  const changeAndFocus = (next: RaceQuery) => {
    change(next);
    headingRef.current?.focus({ preventScroll: true });
  };
  const cleared: RaceQuery = { ...EMPTY_QUERY, sort: query.sort, view: query.view };

  return (
    <div>
      <div className="relative mb-4 lg:mb-8">
        <label htmlFor={SEARCH_ID} className="sr-only">
          大会を検索
        </label>
        <Icon
          name="search"
          size={20}
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink"
        />
        <input
          ref={searchRef}
          id={SEARCH_ID}
          type="search"
          enterKeyHint="search"
          placeholder="大会名・国・都市で検索"
          value={query.q}
          onChange={(e) => setQuery({ ...query, q: e.target.value })}
          className={`${field} min-h-[56px] !pl-12`}
        />
      </div>

      <div className="lg:grid lg:grid-cols-[12.5rem_minmax(0,1fr)] lg:gap-x-10">
        <aside aria-label="絞り込み" className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-2 pl-0.5 pr-1">
            <RaceFilters query={query} onChange={change} />
          </div>
        </aside>

        <section ref={resultsRef} aria-labelledby="results-heading" className="scroll-mt-20">
          <div className="sticky top-[61px] z-30 -mx-5 flex items-center justify-between gap-3 border-b border-line bg-paper px-5 py-2 lg:static lg:mx-0 lg:hidden">
            <button type="button" onClick={() => setSheetOpen(true)} className={`${button('secondary')} !px-4`}>
              <Icon name="filter" />
              絞り込み
              {filterCount > 0 && (
                <span className="rounded bg-lime px-1.5 text-sm tabular-nums">
                  {filterCount}
                  <span className="sr-only">件適用中</span>
                </span>
              )}
            </button>
            <ViewToggle query={query} onChange={setQuery} />
          </div>

          <div className="flex min-h-[44px] flex-wrap items-center justify-between gap-x-6 gap-y-2 pt-4 lg:pt-0">
            <h2 id="results-heading" ref={headingRef} tabIndex={-1} className="text-sm text-muted focus:outline-none">
              <span role="status">
                <span className="font-display text-3xl font-bold tabular-nums text-ink">{races.length}</span>
                <span className="ml-1 font-bold text-ink">大会</span>
                {chips.length > 0 && <span className="ml-2">全{ACTIVE_RACES.length}大会中</span>}
              </span>
            </h2>
            <div className="flex items-center gap-4">
              {query.view === 'list' && (
                <label>
                  <span className="sr-only">並び順</span>
                  <select
                    value={query.sort}
                    onChange={(e) => setQuery({ ...query, sort: e.target.value as Sort })}
                    className="min-h-[44px] rounded-md border border-control bg-surface px-3 text-base text-ink hover:border-ink lg:min-h-[36px]"
                  >
                    {(Object.keys(SORTS) as Sort[]).map((s) => (
                      <option key={s} value={s}>
                        {SORTS[s]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="hidden lg:block">
                <ViewToggle query={query} onChange={setQuery} />
              </div>
            </div>
          </div>

          {chips.length > 0 && (
            <ul aria-label="適用中の条件" className="mt-3 flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <li key={chip.key}>
                  <button
                    type="button"
                    onClick={() => changeAndFocus(chip.without)}
                    aria-label={`${chip.label}を外す`}
                    className="inline-flex min-h-[36px] max-w-full items-center gap-1.5 rounded border border-ink bg-surface px-2.5 text-left text-sm font-bold text-ink hover:bg-sunken"
                  >
                    {chip.label}
                    <Icon name="close" size={14} />
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => changeAndFocus(cleared)}
                  className={`${link} min-h-[36px] px-2 text-sm`}
                >
                  すべて解除
                </button>
              </li>
            </ul>
          )}

          {races.length === 0 ? (
            <NoResults query={settled} cleared={cleared} onChange={changeAndFocus} />
          ) : query.view === 'map' ? (
            <div className="mt-5">
              <WorldMap races={races} />
            </div>
          ) : (
            <>
              <p className="mt-3 text-pretty text-xs leading-relaxed text-muted">
                開催月は例年の月です。日程は公式サイトで確認してください。直行便換算は、東京からの距離で計算した目安です。
              </p>
              <div aria-hidden className={`mt-5 hidden pb-2 text-xs font-bold text-muted ${ROW_COLUMNS}`}>
                <span>開催月</span>
                <span>大会・開催地</span>
                <span>種目・距離</span>
                <span>日本から</span>
              </div>
              <ul ref={listRef} className="mt-4 border-b border-line md:mt-0">
                {rows}
              </ul>
              {races.length > limit && (
                <div className="mt-6 flex flex-col items-center gap-2">
                  <p className="text-sm text-muted">
                    {races.length}大会のうち{limit}大会を表示しています
                  </p>
                  <button type="button" onClick={showMore} className={button('secondary')}>
                    さらに{Math.min(PAGE_SIZE, races.length - limit)}大会を表示
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {sheetOpen && (
        <Sheet
          title="絞り込み"
          onClose={() => {
            setSheetOpen(false);
            change(query);
          }}
          footer={(close) => (
            <>
              <button
                type="button"
                onClick={() => setQuery({ ...query, sports: [], regions: [], months: [] })}
                className={`${button('secondary')} shrink-0`}
              >
                解除
              </button>
              <button type="button" onClick={close} className={`${button('primary')} flex-1`}>
                {races.length}大会を表示
              </button>
            </>
          )}
        >
          {() => <RaceFilters query={query} onChange={setQuery} />}
        </Sheet>
      )}
    </div>
  );
}

function ViewToggle({ query, onChange }: { query: RaceQuery; onChange: (next: RaceQuery) => void }) {
  return (
    <div className="flex gap-1.5" role="group" aria-label="表示の切り替え">
      {(['list', 'map'] as const).map((view) => (
        <button
          type="button"
          key={view}
          onClick={() => onChange({ ...query, view })}
          aria-pressed={query.view === view}
          className={`${toggle(query.view === view)} min-h-[44px] lg:min-h-[36px]`}
        >
          <Icon name={view === 'list' ? 'list' : 'globe'} size={16} />
          {view === 'list' ? '一覧' : '地図'}
        </button>
      ))}
    </div>
  );
}

interface NoResultsProps {
  query: RaceQuery;
  cleared: RaceQuery;
  onChange: (next: RaceQuery) => void;
}

/** Says which condition to drop and what that finds, and offers a plan for an unlisted race. */
function NoResults({ query, cleared, onChange }: NoResultsProps) {
  const options = relaxations(query);
  const q = query.q.trim();
  const unlisted = q !== '' && !RACES.some((race) => matchesText(race, q));
  const ended = endedMatches(q);
  const sport = query.sports.length === 1 ? `&sport=${query.sports[0]}` : '';

  return (
    <div className="mt-6 border-t border-line py-10">
      <p className="text-lg font-bold text-ink">条件に合う大会がありません</p>
      {options.length > 0 && (
        <>
          <p className="mt-2 text-sm text-muted">条件をひとつ外すと見つかります。</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {options.map((o) => (
              <li key={o.key}>
                <button type="button" onClick={() => onChange(o.query)} className={button('secondary')}>
                  {o.label}を外す
                  <span className="font-normal text-muted">{o.count}大会</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <button type="button" onClick={() => onChange(cleared)} className={`${link} mt-4 min-h-[44px] text-sm`}>
        すべて解除して{ACTIVE_RACES.length}大会を見る
      </button>

      {ended.length > 0 && (
        <div className="mt-8 border-t border-line pt-8">
          <p className="font-bold text-ink">開催を終了した大会</p>
          <ul className="mt-2">
            {ended.map((race) => (
              <li key={race.slug}>
                <Link href={`/races/${race.slug}`} className={`${link} inline-flex min-h-[44px] items-center text-sm`}>
                  {race.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {unlisted && (
        <div className="mt-8 border-t border-line pt-8">
          <p className="font-bold text-ink">一覧にない大会でも、プランは作れます</p>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            入力した名前のまま、遠征プランの作成に進めます。
          </p>
          <Link
            href={`/?race=${encodeURIComponent(q)}${sport}`}
            className={`${button('secondary')} mt-4 max-w-full text-left`}
          >
            「{q}」でプランを作る
            <Icon name="arrowRight" />
          </Link>
        </div>
      )}
    </div>
  );
}
