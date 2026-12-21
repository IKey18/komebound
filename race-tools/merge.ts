import { Check, Evidence, Fact, RaceRecord } from '../lib/race-data/schema';

/**
 * Adds what an import brings to what is already known. The rules, in short: fill gaps, accept
 * a newer look at the same source, keep what is confirmed against anything weaker, and write
 * a disagreement down instead of picking a winner. Nothing is ever deleted.
 */

type Deep<T> = T extends (infer U)[] ? Deep<U>[] : T extends object ? { [K in keyof T]?: Deep<T[K]> } : T;
/** An entry to import: any part of a record, and the id. */
export type RacePatch = Deep<RaceRecord> & { id: string };

export interface Change {
  /**
   * add       was empty
   * update    has a different value now
   * recheck   same value, newer date or better source
   * conflict  both values are kept, for a person to decide
   * kept      the import disagreed and was not followed; `reason` says why
   */
  kind: 'add' | 'update' | 'recheck' | 'conflict' | 'kept';
  race: string;
  at: string;
  before?: unknown;
  after?: unknown;
  reason?: string;
}

/** Fields that identify the race; `basics` says where they were read. */
const COVERED_BY_BASICS = ['name', 'nameJa', 'website', 'month', 'place.country', 'place.city', 'place.cityJa', 'place.coords'];
/** Lists where an import can only add entries. */
const GROWING = new Set(['aliases', 'formerNames', 'series', 'officialHosts', 'heldWith']);
/** Units that are taken or left as a whole. */
const FACTS = new Set(['dates', 'place', 'registration', 'fee']);

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Same content, whatever the order of the fields. */
export function same(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]));
  if (!isObject(a) || !isObject(b)) return a === b;
  const keys = (o: Json) => Object.keys(o).filter((k) => o[k] !== undefined);
  return keys(a).length === keys(b).length && keys(a).every((k) => same(a[k], b[k]));
}

const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');
const RANK = { unverified: 1, reported: 2, confirmed: 3, none: 3, conflict: 4 } as const;
type Verdict<T> = { take: T; kind: Change['kind'] } | { keep: string } | undefined;

/** What becomes of a fact when another reading of it arrives. undefined: nothing new. */
export function mergeFact(current: Fact<unknown> | Check, incoming: Fact<unknown> | Check): Verdict<Fact<unknown> | Check> {
  if (same(current, incoming)) return undefined;
  const value = (f: object) => ('value' in f ? f.value : undefined);
  const agrees = (current.status === 'none') === (incoming.status === 'none') && same(value(current), value(incoming));

  if (current.status === 'conflict') {
    const known = current.claims.some((c) => 'source' in incoming && c.source === incoming.source && same(c.value, value(incoming)));
    return known ? undefined : { keep: '情報源が食い違ったまま。どれが正しいか確かめて、replace で決める' };
  }
  if (RANK[incoming.status] < RANK[current.status]) {
    return agrees ? undefined : { keep: `${current.status} の情報を、根拠の弱い ${incoming.status} で置き換えない` };
  }
  if (RANK[incoming.status] > RANK[current.status]) return { take: incoming, kind: agrees ? 'recheck' : 'update' };
  if (incoming.status === 'unverified' || incoming.status === 'conflict') {
    return agrees ? undefined : { keep: '出典の無い値どうし。どちらが正しいか分からない' };
  }

  const [was, now] = [current as Evidence, incoming as Evidence];
  if (agrees) return now.checkedOn > was.checkedOn ? { take: incoming, kind: 'recheck' } : undefined;
  if (now.checkedOn < was.checkedOn) return { keep: `${was.checkedOn} に確認した内容のほうが新しい` };
  // Later on the same site: the site has changed. Otherwise two sources disagree.
  if (now.checkedOn > was.checkedOn && hostOf(now.source) === hostOf(was.source)) return { take: incoming, kind: 'update' };
  if (!('value' in current) || !('value' in incoming)) return { keep: '「該当なし」と「ある」が食い違う。確かめて、replace で決める' };
  const claim = ({ value, source, checkedOn, note }: { value: unknown } & Evidence) => ({ value, source, checkedOn, ...(note && { note }) });
  const claims = [claim(current as never), claim(incoming as never)];
  return { take: { status: 'conflict', claims }, kind: 'conflict' };
}

/**
 * `replace`: names of fields (name, month, dates, licence …) where the import wins whatever
 * is there. For corrections a person has checked.
 */
export function mergeRace(
  current: RaceRecord | undefined,
  patch: RacePatch,
  replace: ReadonlySet<string> = new Set(),
): { race: RaceRecord; changes: Change[] } {
  const changes: Change[] = [];
  if (!current) {
    const race = { editions: [], ...structuredClone(patch) } as unknown as RaceRecord;
    race.editions.sort((a, b) => a.year - b.year);
    return { race, changes: [{ kind: 'add', race: patch.id, at: '', after: race }] };
  }
  const race = structuredClone(current);
  const log = (kind: Change['kind'], at: string, before?: unknown, after?: unknown, reason?: string) =>
    changes.push({ kind, race: race.id, at, before, after, reason });

  function fact(target: Json, key: string, at: string, incoming: unknown) {
    const before = target[key];
    if (before === undefined) {
      target[key] = incoming;
      return log('add', at, undefined, incoming);
    }
    const verdict = mergeFact(before as Check, incoming as Check);
    if (!verdict) return;
    if ('keep' in verdict && !replace.has(key)) return log('kept', at, before, incoming, verdict.keep);
    target[key] = 'keep' in verdict || replace.has(key) ? incoming : verdict.take;
    log('keep' in verdict || replace.has(key) ? 'update' : verdict.kind, at, before, target[key]);
  }

  function plain(target: Json, key: string, at: string, incoming: unknown) {
    const before = target[key];
    if (same(before, incoming)) return;
    if (before === undefined) {
      target[key] = incoming;
      return log('add', at, undefined, incoming);
    }
    if (replace.has(key)) {
      target[key] = incoming;
      return log('update', at, before, incoming);
    }
    if (GROWING.has(key)) {
      const added = (incoming as unknown[]).filter((v) => !(before as unknown[]).includes(v));
      if (added.length === 0) return;
      target[key] = [...(before as unknown[]), ...added];
      return log('add', at, undefined, added);
    }
    log('kept', at, before, incoming, `すでに別の値がある。正しいと確かめたら replace=${key}`);
  }

  /** A page that gives another name, town or distance does not confirm the ones on file. */
  function confirm(target: Json, key: string, at: string, incoming: unknown, covers: (at: string) => boolean) {
    const disputed = changes.some((c) => c.kind === 'kept' && covers(c.at));
    if (!disputed) fact(target, key, at, incoming);
    else if (!same(target[key], incoming)) log('kept', at, target[key], incoming, '食い違う項目を先に解決する');
  }

  /** `into` with every field of `from`, one by one. */
  function fields(into: Json, from: Json, at: string, how: (key: string) => 'fact' | 'object' | 'skip' | 'plain') {
    for (const [key, incoming] of Object.entries(from)) {
      if (incoming === undefined) continue;
      const here = at ? `${at}.${key}` : key;
      const kind = how(key);
      if (kind === 'fact') fact(into, key, here, incoming);
      else if (kind === 'plain') plain(into, key, here, incoming);
      else if (kind === 'object') {
        into[key] ??= {};
        const inner = key === 'facts' ? 'fact' : 'plain';
        fields(into[key] as Json, incoming as Json, here, () => inner);
      }
    }
  }

  const { basics, events, editions, ...rest } = patch as unknown as Json & RacePatch;
  delete (rest as Json).id; // the file name is the id; a patch never renames a race
  fields(race as unknown as Json, rest as Json, '', (key) => (key === 'facts' || key === 'place' ? 'object' : 'plain'));

  for (const event of events ?? []) {
    const known = race.events.find((e) => e.id === event.id);
    if (!known) {
      race.events.push(event as RaceRecord['events'][number]);
      log('add', `events.${event.id}`, undefined, event);
    } else {
      const { check, ...rest } = event as Json;
      fields(known as unknown as Json, rest, `events.${event.id}`, () => 'plain');
      if (check) confirm(known as unknown as Json, 'check', `events.${event.id}.check`, check, (at) => at.startsWith(`events.${event.id}.`));
    }
  }
  for (const edition of editions ?? []) {
    const known = race.editions.find((e) => e.year === edition.year);
    if (!known) {
      race.editions.push(edition as RaceRecord['editions'][number]);
      race.editions.sort((a, b) => a.year - b.year);
      log('add', `editions.${edition.year}`, undefined, edition);
    } else {
      fields(known as unknown as Json, edition as Json, `editions.${edition.year}`, (key) =>
        FACTS.has(key) ? 'fact' : key === 'pages' || key === 'facts' ? 'object' : 'plain',
      );
    }
  }

  if (basics) confirm(race as unknown as Json, 'basics', 'basics', basics, (at) => COVERED_BY_BASICS.includes(at));
  return { race, changes };
}
