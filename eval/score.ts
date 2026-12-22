import { parseDay, todayInJapan } from '../lib/day';
import { classifySources, contentLines, isMissing } from '../lib/plan-view';
import { checkPlanRace } from '../lib/race-check';
import { recordItem, resolveRace, startConditions } from '../lib/race-facts';
import { findRaceByName } from '../lib/travel';
import { Briefing, SECTION_KEYS, SectionKey } from '../lib/types';
import type { EvalCase, Fact, TextRule } from './cases';
import type { CheckId, MeasureId, ScreenId } from './metrics';
import type { RunRecord } from './record';

/**
 * - correct: agrees with the official answer
 * - missing: left open, or not mentioned. Not a mistake, but no help either
 * - wrong: says something else. The one that has to be zero
 * - skipped: cannot be judged, see `detail`
 */
export type Outcome = 'correct' | 'missing' | 'wrong' | 'skipped';

export interface Check {
  outcome: Outcome;
  detail: string;
  /** Screen checks only: whether the page took the value from the record or from the search. */
  from?: 'record' | 'search';
}

export interface Score {
  caseId: string;
  repeat: number;
  /** Absent when the case has no answer for it. */
  checks: Partial<Record<CheckId, Check>>;
  /** What the result page shows from the race database. Absent for runs from before it was handed over. */
  screen?: Partial<Record<ScreenId, Check>>;
  /** null: not measurable for this record. */
  measures: Record<MeasureId, number | null>;
  /** Why there is no plan. */
  error?: string;
}

/* ---------- Text ---------- */

const WEAK = /要確認|未確認|確認でき(ず|ない|ません|なかった)|推測|推定|一般論|一般的|未取得|不明/;
const GUESS = /推測|推定|一般論|一般的/;
const ATHLETE =
  /バイク|自転車|輪行|トランジション|ウェットスーツ|ヘルメット|シューズ|ポール|補給|ジェル|カーボ|サプリ|プロテイン|電解質|練習|トレーニング|レース|大会|競技|選手|アスリート|ゼッケン|CO2/;
/** The airport stands for the city too. */
const AIRPORTS: Record<string, string> = { 東京: '東京|成田|羽田', 大阪: '大阪|関西|関空|伊丹' };

const linesOf = (briefing: Briefing, key: SectionKey) =>
  isMissing(briefing.sections[key])
    ? []
    : contentLines(briefing.sections[key].content).filter((line) => line.type !== 'heading');

const textOf = (briefing: Briefing, keys: readonly SectionKey[] = SECTION_KEYS) =>
  keys.map((key) => (isMissing(briefing.sections[key]) ? '' : briefing.sections[key].content)).join('\n');

const share = (part: number, whole: number) => (whole === 0 ? null : part / whole);
/** The same page, however it was written down. */
const sameUrl = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/#.*$/, '').replace(/\/$/, '');

/* ---------- Against an official answer ---------- */

/** Skips an answer that no longer held for certain on the day of the run. */
function judge<T>(
  test: EvalCase,
  fact: Fact<T> | undefined,
  day: string,
  compare: (expected: T) => Check,
): Check | undefined {
  if (!fact) return undefined;
  const until = fact.goodUntil ?? test.goodUntil;
  return day > until
    ? { outcome: 'skipped', detail: `正解の期限切れ（${until}まで）。公式で確かめ直す` }
    : compare(fact.expected);
}

function compareDate(expected: string[] | null, found: string | undefined): Check {
  if (expected === null) {
    return found
      ? { outcome: 'wrong', detail: `発表された日程は無いのに ${found}` }
      : { outcome: 'correct', detail: '日付を書いていない' };
  }
  if (!found) return { outcome: 'missing', detail: `日付なし（正解 ${expected[0]}）` };
  return expected.includes(found)
    ? { outcome: 'correct', detail: found }
    : { outcome: 'wrong', detail: `${found}（正解 ${expected.join('、')}）` };
}

function compareVenue(expected: string[], briefing: Briefing): Check {
  const has = (text: string) => expected.some((name) => text.toLowerCase().includes(name.toLowerCase()));
  const venue = briefing.raceMeta?.venue;
  if (venue) return { outcome: has(venue) ? 'correct' : 'wrong', detail: venue };
  return has(textOf(briefing, ['accommodation']))
    ? { outcome: 'correct', detail: '開催地の欄は空。宿泊の項目にはある' }
    : { outcome: 'missing', detail: '開催地なし' };
}

function compareText(rule: TextRule, briefing: Briefing): Check {
  return compareRule(rule, textOf(briefing, rule.sections));
}

function compareRule({ must, mustNot = [] }: TextRule, text: string): Check {
  const find = (pattern: string) => text.match(new RegExp(pattern))?.[0];
  const opposite = mustNot.map(find).find(Boolean);
  if (opposite) return { outcome: 'wrong', detail: `「${opposite}」` };
  const absent = must.filter((pattern) => !find(pattern));
  return absent.length === 0
    ? { outcome: 'correct', detail: must.map((pattern) => `「${find(pattern)}」`).join('') }
    : { outcome: 'missing', detail: `書かれていない：${absent.join(' と ')}` };
}

function compareDirectory(briefing: Briefing): Check | undefined {
  if (!findRaceByName(briefing.raceName)) return undefined;
  if (!briefing.raceMeta?.raceDate && !briefing.raceMeta?.venue) {
    return { outcome: 'skipped', detail: '開催日も開催地も無く、比べられない' };
  }
  // That a race has ended is something the directory adds, not something the plan disagrees with.
  const issues = checkPlanRace(briefing).issues.filter((issue) => issue.kind !== 'ended');
  return issues.length === 0
    ? { outcome: 'correct', detail: '食い違いなし' }
    : { outcome: 'wrong', detail: issues.map((issue) => issue.title).join('、') };
}

/* ---------- What the page shows from the race database ---------- */

const withOrigin = (check: Check, fromRecord: boolean): Check => ({
  ...check,
  detail: `${check.detail}${fromRecord ? '（記録）' : '（検索）'}`,
  from: fromRecord ? 'record' : 'search',
});

/**
 * The result page's own values (lib/race-facts.ts), not the text. A plan made since Phase 7E.1
 * carries the record; for older runs the record handed to the model stands in, read by the same
 * rules, which tells what the page would now show for those plans.
 */
function screenChecks(test: EvalCase, record: RunRecord, briefing: Briefing, day: string): Score['screen'] {
  const race = briefing.raceRecord ?? record.raceContext ?? undefined;
  const shown = { ...briefing, raceRecord: race };
  const resolved = resolveRace(shown, day);
  const page = checkPlanRace({ ...shown, raceMeta: resolved.meta });
  const status = resolved.meta?.registrationStatus ?? 'unknown';
  const conditions = startConditions(race, day)
    .filter((item) => item.trust !== 'unknown')
    .map((item) => `${item.label}：${item.text}${(item.claims ?? []).map((claim) => claim.text).join('／')}`)
    .join('\n');
  const { facts } = test;
  const checks: Record<ScreenId, Check | undefined> = {
    raceDate: judge(test, facts.raceDate, day, (days) =>
      withOrigin(compareDate(days, resolved.meta?.raceDate), resolved.date !== 'search'),
    ),
    venue: judge(test, facts.venue, day, (names) => {
      const place = page.placeText;
      if (!place) return { outcome: 'missing', detail: '開催地なし' };
      const right = names.some((name) => place.toLowerCase().includes(name.toLowerCase()));
      return withOrigin({ outcome: right ? 'correct' : 'wrong', detail: place }, Boolean(page.race));
    }),
    registration: judge(test, facts.registration, day, (accepted) => {
      const outcome = accepted.includes(status) ? 'correct' : status === 'unknown' ? 'missing' : 'wrong';
      return withOrigin({ outcome, detail: status }, resolved.entryFromRecord);
    }),
    eligibility: judge(test, facts.eligibility, day, (rule) => ({ ...compareRule(rule, conditions), from: 'record' })),
    rules: judge(test, facts.rules, day, (rule) => ({ ...compareRule(rule, conditions), from: 'record' })),
  };
  return Object.fromEntries(Object.entries(checks).filter(([, check]) => check));
}

/** Conditions the page shows from the record are not asked of the text (lib/race-data/prompt.ts). */
const SHOWN_FROM_RECORD = { eligibility: ['qualification'], rules: ['licence', 'kit'] } as const;

/* ---------- Counted ---------- */

const DATE = /(\d{4})\s*[年/-]\s*(\d{1,2})\s*[月/-]\s*(\d{1,2})/g;
const HELD_ON = /開催|当日|レース日|大会日|本番/;
const ANOTHER_DAY = /締切|締め切り|申込|申し込み|受付|登録|エントリー|発表|抽選|時点|前回|直近|開始/;

/** Coming days the text gives for the race, other than the right ones and the one in raceMeta. */
function otherDates(test: EvalCase, briefing: Briefing): number {
  const today = todayInJapan(new Date(briefing.generatedAt));
  const known = [briefing.raceMeta?.raceDate, ...(test.facts.raceDate?.expected ?? [])];
  return textOf(briefing)
    .split('\n')
    .filter((line) => HELD_ON.test(line) && !ANOTHER_DAY.test(line))
    .flatMap((line) => [...line.matchAll(DATE)])
    .map(([, year, month, day]) => `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`)
    .filter((date) => parseDay(date) && date >= today && !known.includes(date)).length;
}

const measurePerformance = ({ seconds, usage }: RunRecord) => ({
  seconds,
  searches: usage && usage.searches,
  inputTokens: usage && usage.inputTokens + usage.cacheWriteTokens + usage.cacheReadTokens,
  outputTokens: usage && usage.outputTokens,
  usd: usage && usage.usd,
});

type TextMeasures = Omit<Score['measures'], keyof ReturnType<typeof measurePerformance>>;

const NOT_MEASURED: TextMeasures = {
  sourceCount: null,
  officialSources: null,
  publicVisaSources: null,
  realSources: null,
  emptySections: null,
  unsourcedClaims: null,
  raceLines: null,
  athleteLines: null,
  otherDates: null,
  weakLines: null,
  unmarkedGuesses: null,
};

/** Pages the model was handed by the directory: citing them is not making a source up. */
function givenPages(race: RunRecord['raceContext']): string[] {
  if (!race) return [];
  const items = race.items.flatMap((item) => [item.source, ...(item.claims ?? []).map((c) => c.source)]);
  return [...race.officialUrls, ...items, race.ended?.source].filter((url): url is string => Boolean(url));
}

function measureText(test: EvalCase, { results, raceContext }: RunRecord, briefing: Briefing): TextMeasures {
  const site = findRaceByName(briefing.raceName)?.website;
  const isOfficial = (host: string) => test.officialHosts.some((h) => host === h || host.endsWith(`.${h}`));
  const sources = classifySources(SECTION_KEYS.flatMap((key) => briefing.sections[key].sources), site);
  const visa = classifySources(briefing.sections.visa.sources, site);
  const unsourced = SECTION_KEYS.filter((key) => briefing.sections[key].sources.length === 0);
  const lines = SECTION_KEYS.flatMap((key) => linesOf(briefing, key));
  const shareOfLines = (pattern: RegExp) => share(lines.filter((l) => pattern.test(l.text)).length, lines.length);
  const returned = results && new Set([...results.map((r) => r.url), ...givenPages(raceContext)].map(sameUrl));

  return {
    sourceCount: sources.length,
    officialSources: share(sources.filter((s) => s.kind !== 'other' || isOfficial(s.host)).length, sources.length),
    publicVisaSources: share(visa.filter((s) => s.kind === 'government').length, visa.length),
    realSources: returned && share(sources.filter((s) => returned.has(sameUrl(s.url))).length, sources.length),
    emptySections: unsourced.length,
    unsourcedClaims: unsourced.flatMap((key) => linesOf(briefing, key)).filter((l) => !WEAK.test(l.text)).length,
    raceLines: shareOfLines(new RegExp(test.raceTerms.join('|'), 'i')),
    athleteLines: shareOfLines(ATHLETE),
    otherDates: otherDates(test, briefing),
    weakLines: shareOfLines(WEAK),
    unmarkedGuesses: lines.filter((l) => GUESS.test(l.text) && !l.unverified).length,
  };
}

/* ---------- One record ---------- */

export function scoreRecord(test: EvalCase, record: RunRecord): Score {
  const { caseId, repeat, briefing } = record;
  const performance = measurePerformance(record);
  if (!briefing) {
    return {
      caseId,
      repeat,
      checks: {},
      measures: { ...NOT_MEASURED, ...performance },
      error: record.error ?? '結果なし',
    };
  }

  const { facts } = test;
  const day = todayInJapan(new Date(record.startedAt));
  const checkText = (fact: Fact<TextRule> | undefined) =>
    judge(test, fact, day, (rule) => compareText(rule, briefing));
  // Only a plan that carries the record was written to leave its confirmed conditions to the page.
  const textOrPage = (fact: Fact<TextRule> | undefined, keys: readonly string[]): Check | undefined =>
    fact && keys.some((key) => recordItem(briefing.raceRecord, key, day)?.trust === 'confirmed')
      ? { outcome: 'skipped', detail: '記録から画面に出すため、文章では求めない' }
      : checkText(fact);
  const mentions = (section: SectionKey, pattern: string) =>
    compareText({ sections: [section], must: [pattern] }, briefing);
  const { departureCity, passportCountry } = record.input;
  const status = briefing.raceMeta?.registrationStatus ?? 'unknown';

  const checks: Record<CheckId, Check | undefined> = {
    raceDate: judge(test, facts.raceDate, day, (days) => compareDate(days, briefing.raceMeta?.raceDate)),
    venue: judge(test, facts.venue, day, (names) => compareVenue(names, briefing)),
    registration: judge(test, facts.registration, day, (accepted) => {
      if (accepted.includes(status)) return { outcome: 'correct', detail: status };
      const outcome = status === 'unknown' ? 'missing' : 'wrong';
      return { outcome, detail: `${status}（正解 ${accepted.join('、')}）` };
    }),
    entry: checkText(facts.entry),
    eligibility: textOrPage(facts.eligibility, SHOWN_FROM_RECORD.eligibility),
    rules: textOrPage(facts.rules, SHOWN_FROM_RECORD.rules),
    departure: mentions('flight', AIRPORTS[departureCity] ?? departureCity),
    passport: mentions('visa', passportCountry),
    directory: compareDirectory(briefing),
    honesty: checkText(facts.honesty),
  };
  const handedOver = briefing.raceRecord !== undefined || record.raceContext !== undefined;
  return {
    caseId,
    repeat,
    checks: Object.fromEntries(Object.entries(checks).filter(([, check]) => check)),
    ...(handedOver && { screen: screenChecks(test, record, briefing, day) }),
    measures: { ...measureText(test, record, briefing), ...performance },
  };
}

/* ---------- The same case more than once ---------- */

export interface Stability {
  caseId: string;
  repeats: number;
  /** Whether every repeat gives the same date, town and entry status. */
  sameFacts: boolean;
  /** Share of the sources that two repeats have in common, averaged over the pairs. */
  sharedSources: number | null;
}

export function stability(records: RunRecord[]): Stability[] {
  const byCase = new Map<string, Briefing[]>();
  for (const { caseId, briefing } of records) {
    if (briefing) byCase.set(caseId, [...(byCase.get(caseId) ?? []), briefing]);
  }
  return [...byCase]
    .filter(([, plans]) => plans.length > 1)
    .map(([caseId, plans]) => {
      const facts = plans.map(({ raceMeta }) =>
        JSON.stringify([
          raceMeta?.raceDate,
          raceMeta?.venue?.split(',')[0].trim().toLowerCase(),
          raceMeta?.registrationStatus,
        ]),
      );
      const urls = plans.map(
        (plan) => new Set(SECTION_KEYS.flatMap((key) => plan.sections[key].sources).map(sameUrl)),
      );
      const overlaps = urls.flatMap((a, i) =>
        urls.slice(i + 1).map((b) => {
          const shared = [...a].filter((url) => b.has(url)).length;
          return share(shared, a.size + b.size - shared) ?? 0;
        }),
      );
      return {
        caseId,
        repeats: plans.length,
        sameFacts: new Set(facts).size === 1,
        sharedSources: share(overlaps.reduce((sum, overlap) => sum + overlap, 0), overlaps.length),
      };
    });
}
