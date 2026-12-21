import { parseDay } from '../lib/day';
import {
  DISCIPLINES,
  ENTRY_METHODS,
  ENTRY_STATES,
  FORMATS,
  RaceRecord,
  SERIES,
  TOPICS,
} from '../lib/race-data/schema';

/**
 * The structure of a race file, written once: it says which fields exist and which are
 * required, and its order is the order the fields are saved in. lib/race-data/schema.ts has
 * the same as types; what the values mean together is checked in rules.ts.
 */

type Fail = (at: string, message: string) => void;
interface Rule {
  check(value: unknown, at: string, fail: Fail): void;
  /** The value with its fields in the usual order. */
  tidy(value: unknown): unknown;
  optional?: boolean;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const under = (at: string, key: string | number) => (at ? `${at}.${key}` : String(key));

/* ---------- Building blocks ---------- */

const value = (what: string, ok: (value: unknown) => boolean): Rule => ({
  check: (v, at, fail) => ok(v) || fail(at, `${what}ではない：${JSON.stringify(v)}`),
  tidy: (v) => v,
});
const opt = (rule: Rule): Rule => ({ ...rule, optional: true });

const text = value('前後に空白のない文字列', (v) => typeof v === 'string' && v !== '' && v === v.trim());
const slug = value('小文字の英数字とハイフンのID', (v) => typeof v === 'string' && /^[a-z0-9]+(?:[-.][a-z0-9]+)*$/.test(v));
const day = value('実在する日付（YYYY-MM-DD）', (v) => typeof v === 'string' && parseDay(v) !== null);
const host = value('www. を除いたホスト名', (v) => typeof v === 'string' && /^(?!www\.)[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v));
const url = value('https のURL', (v) => {
  if (typeof v !== 'string' || /\s/.test(v)) return false;
  const parsed = URL.canParse(v) ? new URL(v) : null;
  return parsed?.protocol === 'https:' && parsed.hostname.includes('.') && !parsed.username;
});
const number = (what: string, min: number, max: number, whole = false) =>
  value(`${what}（${min}〜${max}${whole ? 'の整数' : ''}）`, (v) =>
    typeof v === 'number' && v >= min && v <= max && (!whole || Number.isInteger(v)),
  );
const oneOf = (options: readonly string[]) =>
  value(`${options.join(' / ')} のどれか`, (v) => typeof v === 'string' && options.includes(v));

const list = (rule: Rule, unique = true): Rule => ({
  check(v, at, fail) {
    if (!Array.isArray(v) || v.length === 0) return fail(at, '1件以上のリストではない');
    v.forEach((entry, i) => rule.check(entry, under(at, i), fail));
    if (unique && new Set(v.map((entry) => JSON.stringify(entry))).size < v.length) fail(at, '同じものが2つある');
  },
  tidy: (v) => (Array.isArray(v) ? v.map(rule.tidy) : v),
});

const object = (fields: Record<string, Rule>): Rule => ({
  check(v, at, fail) {
    if (!isObject(v)) return fail(at, 'オブジェクトではない');
    for (const [key, rule] of Object.entries(fields)) {
      if (v[key] === undefined && !rule.optional) fail(under(at, key), '必須の項目が無い');
    }
    for (const [key, entry] of Object.entries(v)) {
      if (!Object.hasOwn(fields, key)) fail(under(at, key), '知らない項目（つづりの間違い？）');
      else if (entry !== undefined) fields[key].check(entry, under(at, key), fail);
    }
  },
  tidy(v) {
    if (!isObject(v)) return v;
    const known = Object.keys(fields).filter((key) => v[key] !== undefined);
    const rest = Object.keys(v).filter((key) => !Object.hasOwn(fields, key));
    return Object.fromEntries([...known, ...rest].map((key) => [key, (fields[key] ?? value('', () => true)).tidy(v[key])]));
  },
});

/** The fields depend on `status`; the order in which they are saved does not. */
const byStatus = (variants: Record<string, Record<string, Rule>>): Rule => ({
  check(v, at, fail) {
    if (!isObject(v)) return fail(at, 'オブジェクトではない');
    const status = v.status;
    if (typeof status !== 'string' || !Object.hasOwn(variants, status)) {
      return fail(under(at, 'status'), `${Object.keys(variants).join(' / ')} のどれかではない：${JSON.stringify(status)}`);
    }
    object({ status: text, ...variants[status] }).check(v, at, fail);
  },
  tidy: (v) => object({ status: text, ...Object.assign({}, ...Object.values(variants)) }).tidy(v),
});

/* ---------- The race ---------- */

const evidence = { source: url, checkedOn: day, note: opt(text) };
const fact = (rule: Rule) =>
  byStatus({
    confirmed: { value: rule, ...evidence },
    reported: { value: rule, ...evidence },
    none: evidence,
    unverified: { value: rule, note: opt(text) },
    conflict: {
      claims: {
        ...list(object({ value: rule, ...evidence })),
        check(v, at, fail) {
          if (!Array.isArray(v) || v.length < 2) return fail(at, '食い違いには2つ以上の情報源が要る');
          list(object({ value: rule, ...evidence })).check(v, at, fail);
        },
      },
    },
  });
const entryState = oneOf(Object.keys(ENTRY_STATES));
const check = byStatus({ confirmed: evidence, reported: evidence, unverified: { note: opt(text) } });

const notes = list(
  object({
    text,
    for: opt(object({ events: opt(list(slug)), nationalities: opt(list(text)), category: opt(text), entry: opt(text) })),
  }),
);
const topicFacts = (scope: 'race' | 'edition') =>
  object(
    Object.fromEntries(
      Object.entries(TOPICS)
        .filter(([, topic]) => topic.scope === scope)
        .map(([id]) => [id, opt(fact(notes))]),
    ),
  );

/** { "種目ID": … } */
const perEvent = (rule: Rule): Rule => ({
  check(v, at, fail) {
    if (!isObject(v) || Object.keys(v).length === 0) return fail(at, '種目IDごとの値ではない');
    for (const [key, entry] of Object.entries(v)) rule.check(entry, under(at, key), fail);
  },
  tidy: (v) => v,
});

/**
 * `need` is `opt` for a file to import, which only has to bring what it wants to add. What
 * tells the parts apart (id, year) is always required.
 */
function race(need: (rule: Rule) => Rule): Rule {
  const edition = object({
    year: number('年', 1900, 2100, true),
    name: opt(text),
    number: opt(number('第何回', 1, 999, true)),
    dates: opt(fact(object({ start: day, end: opt(day), byEvent: opt(perEvent(day)) }))),
    place: opt(fact(object({ city: opt(text), venue: opt(text) }))),
    registration: opt(
      fact(
        object({
          state: opt(entryState),
          byEvent: opt(perEvent(entryState)),
          methods: opt(list(oneOf(Object.keys(ENTRY_METHODS)))),
          opensOn: opt(day),
          closesOn: opt(day),
        }),
      ),
    ),
    fee: opt(
      fact(
        list(
          object({
            amount: number('金額', 0, 10_000_000),
            currency: value('3文字の通貨コード', (v) => typeof v === 'string' && /^[A-Z]{3}$/.test(v)),
            event: opt(slug),
          }),
        ),
      ),
    ),
    pages: opt(object({ race: opt(url), entry: opt(url), guide: opt(url) })),
    facts: opt(topicFacts('edition')),
    disruption: opt(object({ kind: oneOf(['cancelled', 'postponed']), source: url, checkedOn: day, note: text })),
  });
  const event = object({
    id: slug,
    name: need(text),
    format: need(oneOf(Object.keys(FORMATS))),
    distanceKm: opt(number('距離', 0.1, 2000)),
    climbM: opt(number('累積標高', 0, 100_000)),
    distanceText: opt(text),
    divisions: opt(list(text)),
    check: opt(check),
  });

  return object({
    id: slug,
    name: need(text),
    nameJa: need(text),
    aliases: opt(list(text)),
    formerNames: opt(list(text)),
    discipline: need(oneOf(Object.keys(DISCIPLINES))),
    series: opt(list(oneOf(Object.keys(SERIES)))),
    organizer: opt(text),
    website: need(url),
    officialHosts: opt(list(host)),
    place: need(
      object({
        country: need(text),
        city: need(text),
        cityJa: need(text),
        coords: need(
          value('[経度, 緯度]', (v) =>
            Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number') && Math.abs(v[0]) <= 180 && Math.abs(v[1]) <= 90,
          ),
        ),
        timeZone: opt(value('タイムゾーン名（Asia/Tokyo など）', (v) => typeof v === 'string' && isTimeZone(v))),
      }),
    ),
    month: need(number('月', 1, 12, true)),
    basics: need(check),
    description: opt(text),
    tagline: opt(text),
    badge: opt(text),
    photo: opt(
      object({
        license: oneOf(['Unsplash']),
        image: value('Unsplashの画像ID', (v) => typeof v === 'string' && /^[0-9a-f-]+$/.test(v)),
        page: value('Unsplashの写真ID', (v) => typeof v === 'string' && /^[\w-]+$/.test(v)),
        author: text,
        place: text,
        position: opt(text),
      }),
    ),
    order: opt(number('並び順', 1, 10_000, true)),
    events: need(list(event)),
    heldWith: opt(list(slug)),
    facts: opt(topicFacts('race')),
    editions: need({ ...list(edition), check: (v, at, fail) => (Array.isArray(v) && v.length === 0 ? undefined : list(edition).check(v, at, fail)) }),
    ended: opt(object({ note: text, source: url, checkedOn: day, successor: opt(slug) })),
  });
}

function isTimeZone(name: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

const RACE = race((rule) => rule);
const PATCH = race(opt);

/** Every structural mistake in a race file. No mistakes: it is a RaceRecord. */
export const checkShape = (file: unknown, fail: Fail) => RACE.check(file, '', fail);
/** The same for an entry to import, where only `id` is required. */
export const checkPatchShape = (entry: unknown, fail: Fail) => PATCH.check(entry, '', fail);

const WIDTH = 100;

const inline = (v: unknown): string =>
  Array.isArray(v)
    ? `[${v.map(inline).join(', ')}]`
    : isObject(v)
      ? `{ ${Object.entries(v).map(([key, entry]) => `${JSON.stringify(key)}: ${inline(entry)}`).join(', ')} }`
      : JSON.stringify(v);

/** JSON that keeps on one line whatever fits there, so that a changed fact is a short diff. */
function pretty(v: unknown, indent = ''): string {
  const line = inline(v);
  if (typeof v !== 'object' || v === null || (indent && indent.length + line.length <= WIDTH)) return line;
  const inner = `${indent}  `;
  const [open, close] = Array.isArray(v) ? '[]' : '{}';
  const lines = Array.isArray(v)
    ? v.map((entry) => inner + pretty(entry, inner))
    : Object.entries(v).map(([key, entry]) => `${inner}${JSON.stringify(key)}: ${pretty(entry, inner)}`);
  return `${open}\n${lines.join(',\n')}\n${indent}${close}`;
}

/** The text of a race file, with the fields in the usual order. */
export const raceFileText = (record: RaceRecord): string => `${pretty(RACE.tidy(record))}\n`;
