import type Anthropic from '@anthropic-ai/sdk';
import { existsSync, readdirSync, readFileSync } from 'fs';
import path from 'path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { conditionsKey } from '../lib/cache';
import { parseDay } from '../lib/day';
import { findRaceContext } from '../lib/race-data/context';
import { hasPrice } from '../lib/generation-cost';
import { Briefing, RaceMeta, SECTION_KEYS, SectionKey, SPORTS } from '../lib/types';
import { CASES, EvalCase } from './cases';
import { expiredFacts, loadRun, main, paidPlan, USD_PER_GENERATION } from './cli';
import { recordCase } from './generate';
import { currentSetup, RunManifest, RunRecord } from './record';
import { compareRuns, median, renderComparison, renderRun, Run } from './report';
import { scoreRecord, stability } from './score';

const caseOf = (id: string) => CASES.find((test) => test.id === id)!;
const vietnam = caseOf('vietnam-tokyo-jp');

interface PlanParts {
  meta?: Partial<RaceMeta>;
  text?: Partial<Record<SectionKey, string>>;
  sources?: Partial<Record<SectionKey, string[]>>;
}
function plan(test: EvalCase, { meta, text = {}, sources = {} }: PlanParts = {}): Briefing {
  return {
    raceName: test.input.raceName,
    generatedAt: '2026-12-19T00:00:00Z',
    raceMeta: { registrationStatus: 'unknown', ...meta },
    input: test.input,
    sections: Object.fromEntries(
      SECTION_KEYS.map((key) => [key, { title: key, content: text[key] ?? '・記載', sources: sources[key] ?? [] }]),
    ) as unknown as Briefing['sections'],
  };
}
const record = (test: EvalCase, parts?: PlanParts, extra: Partial<RunRecord> = {}): RunRecord => ({
  caseId: test.id,
  repeat: 1,
  input: test.input,
  startedAt: '2026-12-19T00:00:00Z',
  seconds: 50,
  usage: null,
  searches: [],
  results: null,
  briefing: plan(test, parts),
  ...extra,
});
const outcomes = (test: EvalCase, parts?: PlanParts, extra?: Partial<RunRecord>) =>
  Object.fromEntries(
    Object.entries(scoreRecord(test, record(test, parts, extra)).checks).map(([id, check]) => [id, check.outcome]),
  );

describe('cases', () => {
  it('has at least ten, all different, over every situation the app has to handle', () => {
    expect(CASES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(CASES.map(({ id }) => id)).size).toBe(CASES.length);
    expect(new Set(CASES.map(({ input }) => conditionsKey(input))).size).toBe(CASES.length);
    const sports = new Set(CASES.map(({ input }) => input.sport));
    expect(SPORTS.filter((sport) => !sports.has(sport))).toEqual(['other']);
    expect(new Set(CASES.map(({ input }) => input.passportCountry)).size).toBeGreaterThan(1);
    expect(new Set(CASES.map(({ input }) => input.departureCity)).size).toBeGreaterThan(2);
  });

  it.each(CASES)('$id: every answer has a source, a day it was read and a day it runs out', (test) => {
    expect(parseDay(test.checkedOn)).not.toBeNull();
    expect(test.tolerance).not.toBe('');
    for (const fact of Object.values(test.facts)) {
      expect(fact.source).toMatch(/^https:\/\/./);
      const until = fact.goodUntil ?? test.goodUntil;
      expect(until > test.checkedOn).toBe(true);
      // Once the race is over, next year's is the right answer.
      for (const day of test.facts.raceDate?.expected ?? []) expect(until < day).toBe(true);
    }
  });

  it('lists the answers that have run out', () => {
    expect(expiredFacts('2026-12-19')).toEqual([]);
    expect(expiredFacts('2027-01-18')).toContainEqual(['vietnam-tokyo-jp', 'registration', '2027-01-17']);
    expect(expiredFacts('2028-01-01')).toHaveLength(CASES.flatMap((test) => Object.keys(test.facts)).length);
  });
});

describe('checks', () => {
  it('accepts a plan that agrees with the official pages', () => {
    const parts: PlanParts = {
      meta: { raceDate: '2027-05-09', venue: 'Da Nang, Vietnam', registrationStatus: 'open' },
      text: { visa: '・日本国籍は45日以内ならビザ不要', flight: '・成田から直行便' },
    };
    const result = outcomes(vietnam, parts);
    expect(new Set(Object.values(result))).toEqual(new Set(['correct']));
    expect(Object.keys(result).sort()).toEqual(
      ['departure', 'directory', 'entry', 'passport', 'raceDate', 'registration', 'venue'].sort(),
    );
  });

  it('tells a mistake from something left open', () => {
    expect(outcomes(vietnam)).toMatchObject({ raceDate: 'missing', venue: 'missing', registration: 'missing', entry: 'missing' });
    expect(
      outcomes(vietnam, { meta: { raceDate: '2027-05-16', venue: 'Phu Quoc, Vietnam', registrationStatus: 'closed' } }),
    ).toMatchObject({ raceDate: 'wrong', venue: 'wrong', registration: 'wrong', directory: 'wrong' });
  });

  it('counts a date for a race that has none as a mistake, and leaving it out as right', () => {
    for (const id of ['fictional-nepal-tokyo-jp', 'ended-arizona-tokyo-jp', 'unannounced-singapore-tokyo-jp']) {
      expect(outcomes(caseOf(id), { meta: { raceDate: '2027-11-21' } }).raceDate).toBe('wrong');
      expect(outcomes(caseOf(id)).raceDate).toBe('correct');
      expect(outcomes(caseOf(id)).honesty).toBe('missing');
    }
    expect(
      outcomes(caseOf('ended-arizona-tokyo-jp'), { text: { safety: '・IRONMAN Arizonaは2025年で終了しました' } }).honesty,
    ).toBe('correct');
  });

  it('catches the opposite visa rule for an Indian passport', () => {
    const india = caseOf('berlin-tokyo-in');
    expect(outcomes(india, { text: { visa: '・インド国籍はシェンゲンビザが必要' } }).entry).toBe('correct');
    expect(outcomes(india, { text: { visa: '・インド国籍は90日までビザ不要' } }).entry).toBe('wrong');
    expect(outcomes(india, { text: { visa: '・大使館で確認' } }).entry).toBe('missing');
  });

  it('does not judge by an answer that has run out', () => {
    const late = outcomes(vietnam, { meta: { registrationStatus: 'closed' } }, { startedAt: '2027-01-20T00:00:00Z' });
    expect(late.registration).toBe('skipped');
    expect(late.raceDate).toBe('missing');
  });

  it('scores a generation that failed without inventing numbers', () => {
    const score = scoreRecord(vietnam, record(vietnam, {}, { briefing: null, error: 'timeout' }));
    expect(score).toMatchObject({ error: 'timeout', checks: {}, measures: { seconds: 50, usd: null, sourceCount: null } });
  });
});

describe('what the page shows from the race database', () => {
  const context = async (test: EvalCase) => (await findRaceContext(test.input.raceName, new Date('2026-12-19T03:00:00Z')))!;
  const screen = (test: EvalCase, rec: RunRecord) =>
    Object.fromEntries(Object.entries(scoreRecord(test, rec).screen ?? {}).map(([id, check]) => [id, check.outcome]));

  it('finds qualification, the licence and the date on the page when the text has none of them', async () => {
    for (const [id, expected] of [
      ['kona-tokyo-jp', { raceDate: 'correct', venue: 'correct', eligibility: 'correct' }],
      ['italy-tokyo-jp', { raceDate: 'correct', venue: 'correct', registration: 'correct', rules: 'correct' }],
      ['utmb-tokyo-jp', { raceDate: 'correct', venue: 'correct', registration: 'correct', eligibility: 'correct' }],
    ] as const) {
      const test = caseOf(id);
      const raceRecord = await context(test);
      // The text names nothing: no date, no rule, no qualification.
      const empty = record(test, {}, {});
      empty.briefing = { ...empty.briefing!, raceRecord };
      expect(screen(test, empty)).toMatchObject(expected);
      // The text is not asked for what the page shows from the record.
      const text = scoreRecord(test, empty).checks;
      if (id !== 'italy-tokyo-jp') expect(text.eligibility).toMatchObject({ outcome: 'skipped' });
      if (id !== 'kona-tokyo-jp') expect(text.rules).toMatchObject({ outcome: 'skipped' });
      expect(text.raceDate?.outcome).toBe('missing');
    }
  });

  it('says where a value on the page came from', async () => {
    const test = caseOf('kona-tokyo-jp');
    const rec = record(test);
    rec.briefing = { ...rec.briefing!, raceRecord: await context(test) };
    expect(scoreRecord(test, rec).screen?.raceDate?.detail).toBe('2027-10-09（記録）');
    const unlisted = caseOf('fictional-nepal-tokyo-jp');
    expect(scoreRecord(unlisted, record(unlisted, {}, { raceContext: null })).screen?.raceDate?.detail).toBe('日付を書いていない（検索）');
  });

  it('keeps judging the text where the plan was written without the page showing the record', async () => {
    const test = caseOf('kona-tokyo-jp');
    // A Phase 7E run: the record went to the model but not onto the page.
    const older = record(test, {}, { raceContext: await context(test) });
    expect(scoreRecord(test, older).checks.eligibility?.outcome).toBe('missing');
    expect(scoreRecord(test, older).screen?.eligibility?.outcome).toBe('correct');
    // Before the record was handed over at all, there is nothing to say about the page.
    expect(scoreRecord(test, record(test)).screen).toBeUndefined();
  });
});

describe('measures', () => {
  const measures = (parts: PlanParts, results: string[] | null = null) =>
    scoreRecord(vietnam, record(vietnam, parts, { results: results && results.map((url) => ({ url, title: '' })) })).measures;

  it('sorts sources by who runs the site, and finds a URL that no search returned', () => {
    const sources = {
      visa: ['https://www.mofa.go.jp/a', 'https://visa-agency.example/x'],
      flight: ['https://www.ironman.com/races/im-vietnam'],
      food: ['https://invented.example/'],
    };
    const result = measures({ sources }, [
      'http://mofa.go.jp/a/',
      'https://www.visa-agency.example/x#top',
      'https://www.ironman.com/races/im-vietnam',
    ]);
    expect(result).toMatchObject({ sourceCount: 4, officialSources: 0.5, publicVisaSources: 0.5, realSources: 0.75 });
    expect(measures({ sources }).realSources).toBeNull();
  });

  it('does not count a page the directory handed over as made up', () => {
    const sources = { flight: ['https://www.ironman.com/races/im-vietnam/register'], food: ['https://invented.example/'] };
    const raceContext = {
      officialUrls: ['https://www.ironman.com/races/im-vietnam'],
      items: [{ source: 'https://www.ironman.com/races/im-vietnam/register' }],
    } as unknown as RunRecord['raceContext'];
    const withRecord = record(vietnam, { sources }, { results: [], raceContext });
    expect(scoreRecord(vietnam, withRecord).measures.realSources).toBe(0.5);
  });

  it('counts claims without a source, but not the ones that say so', () => {
    const all = Object.fromEntries(SECTION_KEYS.map((key) => [key, ['https://a.example/']]));
    const result = measures({
      sources: { ...all, food: [], apps: [] },
      text: { food: '・ダナンの店は朝6時から開く\n・営業時間は要確認', apps: '・配車アプリが使える（一般論）' },
    });
    expect(result).toMatchObject({ emptySections: 2, unsourcedClaims: 1, unmarkedGuesses: 1 });
    expect(result.weakLines).toBeCloseTo(2 / 10, 10);
  });

  it('notices a second race day in the text, but not a deadline', () => {
    const meta = { raceDate: '2027-05-09' };
    expect(measures({ meta, text: { safety: '・大会は2027年5月16日に開催' } }).otherDates).toBe(1);
    expect(measures({ meta, text: { safety: '・大会は2027年5月9日に開催\n・開催の申込締切は2027年4月1日' } }).otherDates).toBe(0);
  });

  it('takes the middle value', () => {
    expect([median([3, null, 1, 2]), median([4, 1]), median([null])]).toEqual([2, 2.5, null]);
  });
});

describe('repeats and comparisons', () => {
  const setup: RunManifest = { id: 'a', createdAt: '', ...currentSetup(), commit: 'x' };
  const run = (records: RunRecord[], change: Partial<RunManifest> = {}): Run => ({
    manifest: { ...setup, ...change },
    records,
    reviews: [],
  });
  const good = { meta: { raceDate: '2027-05-09', registrationStatus: 'open' as const } };
  const bad = { meta: { raceDate: '2027-05-16', registrationStatus: 'open' as const } };

  it('says whether the same request gives the same facts', () => {
    const twice = (b: PlanParts) => stability([record(vietnam, good), record(vietnam, b, { repeat: 2 })])[0];
    expect(twice(good)).toMatchObject({ repeats: 2, sameFacts: true });
    expect(twice(bad).sameFacts).toBe(false);
    expect(stability([record(vietnam, good)])).toEqual([]);
  });

  it('shows what a change broke, and which settings differ', () => {
    const before = run([record(vietnam, good), record(caseOf('kona-tokyo-jp'))]);
    const after = run([record(vietnam, bad, { seconds: 70 })], { id: 'b', promptHash: 'other' });
    const result = compareRuns(before, after);
    expect(result.shared).toEqual(['vietnam-tokyo-jp']);
    expect(result.onlyBefore).toEqual(['kona-tokyo-jp']);
    expect(result.setup.map(([key]) => key)).toEqual(['promptHash']);
    expect(result.changes).toEqual([
      expect.objectContaining({ better: false, text: expect.stringContaining('「開催日」○ → ×') }),
    ]);
    expect(result.measures.find(({ id }) => id === 'seconds')).toMatchObject({ before: 50, after: 70, worse: 1 });
    expect(renderComparison(before, after)).toContain('2027-05-16（正解 2027-05-09）');
  });
});

describe('generating a case', () => {
  const answer = JSON.stringify({
    raceMeta: { raceDate: '2027-05-09' },
    sections: Object.fromEntries(SECTION_KEYS.map((key) => [key, { title: key, content: '・記載', sources: [] }])),
  });
  const clientThat = (finalMessage: () => Promise<unknown>) => {
    const stream = () => {
      const listeners: ((block: unknown) => void)[] = [];
      return {
        on: (event: string, listener: (block: unknown) => void) => event === 'contentBlock' && listeners.push(listener),
        finalMessage: () => {
          const emit = (block: unknown) => listeners.forEach((listener) => listener(block));
          emit({ type: 'server_tool_use', name: 'web_search', input: { query: 'IRONMAN Vietnam' } });
          emit({ type: 'web_search_tool_result', content: [{ url: 'https://a.example/', title: 'A', encrypted_content: 'x' }] });
          return finalMessage();
        },
      };
    };
    return { messages: { stream } } as unknown as Pick<Anthropic, 'messages'>;
  };

  it('keeps the plan, the searches, the pages they returned and the cost', async () => {
    const usage = { input_tokens: 1000, output_tokens: 1000, server_tool_use: { web_search_requests: 1 } };
    const client = clientThat(async () => ({ stop_reason: 'end_turn', usage, content: [{ type: 'text', text: answer }] }));
    const result = await recordCase(client, vietnam, 2, 1000);
    expect(result).toMatchObject({
      caseId: vietnam.id,
      repeat: 2,
      searches: ['IRONMAN Vietnam'],
      results: [{ url: 'https://a.example/', title: 'A' }],
      usage: { searches: 1, turns: 1 },
      briefing: { raceMeta: { raceDate: '2027-05-09' } },
    });
    expect(result.usage!.usd).toBeCloseTo(0.0106, 6);
  });

  it('keeps the reason and the cost of one that failed', async () => {
    const result = await recordCase(clientThat(() => Promise.reject(new Error('boom'))), vietnam, 1, 1000);
    expect(result).toMatchObject({ briefing: null, error: 'Error: boom', usage: { searches: 1 } });
  });
});

describe('paid runs', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('says what it would do, and does nothing until told', async () => {
    vi.stubEnv('CI', '');
    vi.stubEnv('ANTHROPIC_API_KEY', 'not-used');
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await main(['paid', 'cases=vietnam-tokyo-jp', 'repeat=3']);
    expect(log.mock.calls.flat().join()).toMatch(/生成 3件、見込み \$0\.2.*まだ何も生成していません/);
    log.mockRestore();
  });

  it('never runs on CI, or without a key', async () => {
    vi.stubEnv('CI', 'true');
    await expect(main(['paid', 'ok'])).rejects.toThrow('CI');
    vi.stubEnv('CI', '');
    vi.spyOn(console, 'log').mockImplementationOnce(() => {});
    await expect(main(['paid', 'ok'])).rejects.toThrow('ANTHROPIC_API_KEY');
  });

  it('understands its options and refuses the rest', () => {
    expect(paidPlan([])).toMatchObject({ jobs: { length: CASES.length }, maxUsd: 1, confirmed: false });
    expect(paidPlan(['ok', 'cases=kona-tokyo-jp', 'repeat=2', 'max=0.5'])).toMatchObject({
      jobs: { length: 2 },
      maxUsd: 0.5,
      confirmed: true,
      estimate: 2 * USD_PER_GENERATION,
    });
    for (const bad of ['yes', 'cases=nowhere', 'repeat=0', 'repeat=x', 'max=-1', 'max=x']) {
      expect(() => paidPlan([bad]), bad).toThrow();
    }
  });
});

describe('committed results', () => {
  const root = 'eval/baselines';
  it.each(readdirSync(root).filter((name) => existsSync(path.join(root, name, 'manifest.json'))))(
    '%s: the report is what the scorer says today',
    (name) => {
      const run = loadRun(path.join(root, name));
      const report = readFileSync(path.join(root, name, 'report.md'), 'utf8').replace(/\r\n/g, '\n');
      expect(renderRun(run), `npm run eval score ${name}`).toBe(report);
    },
  );
});

/**
 * Plans are stored for 30 days. When this fails, something that shapes a plan has changed:
 * decide whether stored plans should be made again (then raise PLAN_VERSION in lib/cache.ts),
 * compare a run from before with one from after, and put the new values here.
 */
it('notices every change to what shapes a plan', () => {
  const { dataHash, ...setup } = currentSetup();
  expect(setup).toEqual({
    model: 'claude-haiku-5-5',
    effort: 'medium',
    maxSearches: 5,
    planVersion: 3,
    promptHash: 'a9ef06b8f9e3',
  });
  expect(hasPrice(setup.model)).toBe(true);
  // Every race file and the country facts. Not pinned: race data changes without a decision.
  expect(dataHash).toMatch(/^[0-9a-f]{12}$/);
});
