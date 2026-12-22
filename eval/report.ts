import { CASES } from './cases';
import {
  CHECK_IDS,
  CheckId,
  CHECKS,
  GROUP_LABELS,
  HUMAN,
  HUMAN_IDS,
  HumanId,
  Measure,
  MEASURE_IDS,
  MeasureId,
  MEASURES,
  SCREEN,
  SCREEN_IDS,
} from './metrics';
import type { RunManifest, RunRecord } from './record';
import { Outcome, Score, scoreRecord, stability } from './score';

/** A person's answers, kept in review.json beside the records. null: nobody has looked yet. */
export interface Review {
  caseId: string;
  repeat: number;
  /** Who looked and when, so that "checked" means something. */
  reviewer: string;
  reviewedOn: string;
  answers: Record<HumanId, { ok: boolean | null; note: string }>;
}

export interface Run {
  manifest: RunManifest;
  records: RunRecord[];
  reviews: Review[];
}

const MARK: Record<Outcome, string> = { correct: '○', missing: '△', wrong: '×', skipped: '－' };
const OUTCOMES = Object.keys(MARK) as Outcome[];

export function scoreRun({ records }: Run): Score[] {
  return records.map((record) => {
    const test = CASES.find(({ id }) => id === record.caseId);
    if (!test) throw new Error(`eval/cases.ts に ${record.caseId} がありません`);
    return scoreRecord(test, record);
  });
}

export const emptyReview = ({ caseId, repeat }: RunRecord): Review => ({
  caseId,
  repeat,
  reviewer: '',
  reviewedOn: '',
  answers: Object.fromEntries(HUMAN_IDS.map((id) => [id, { ok: null, note: '' }])) as Review['answers'],
});

/* ---------- Numbers ---------- */

const numbers = (values: (number | null)[]) => values.filter((v): v is number => v !== null).sort((a, b) => a - b);

export function median(values: (number | null)[]): number | null {
  const sorted = numbers(values);
  const middle = sorted.length / 2;
  if (sorted.length === 0) return null;
  return sorted.length % 2 ? sorted[Math.floor(middle)] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function format(value: number | null, unit: Measure['unit']): string {
  if (value === null) return '－';
  if (unit === '%') return `${Math.round(value * 100)}%`;
  if (unit === '$') return `$${value.toFixed(3)}`;
  if (unit === 'トークン') return Math.round(value).toLocaleString('en-US');
  return `${Number(value.toFixed(1))}${unit}`;
}

const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => '---'), ...rows].map((row) => `| ${row.map((c) => c.replace(/\|/g, '／')).join(' | ')} |`).join('\n');

/* ---------- One run ---------- */

const SETUP_LABELS: [keyof RunManifest, string][] = [
  ['model', 'モデル'],
  ['effort', '思考の量'],
  ['maxSearches', '検索の上限'],
  ['promptHash', '指示文'],
  ['dataHash', '大会・国のデータ'],
  ['planVersion', 'プランの版'],
  ['commit', 'コミット'],
];

const nameOf = ({ caseId, repeat }: { caseId: string; repeat: number }) => `${caseId}${repeat > 1 ? ` #${repeat}` : ''}`;
const isReviewed = (review: Review) => Boolean(review.reviewer && review.reviewedOn);

export function renderRun(run: Run): string {
  const { manifest, records, reviews } = run;
  const scores = scoreRun(run);
  const count = (id: CheckId, outcome: Outcome) => scores.filter((s) => s.checks[id]?.outcome === outcome).length;
  const findings = scores.flatMap((score) => [
    ...(score.error ? [`- **生成できず** ${nameOf(score)}：${score.error}`] : []),
    ...CHECK_IDS.flatMap((id) => {
      const check = score.checks[id];
      return check && check.outcome !== 'correct'
        ? [`- ${MARK[check.outcome]} ${nameOf(score)}「${CHECKS[id].label}」${check.detail}`]
        : [];
    }),
  ]);
  const screen = renderScreen(scores);
  const costs = numbers(scores.map((s) => s.measures.usd));
  const spent = costs.length ? format(costs.reduce((sum, usd) => sum + usd, 0), '$') : '記録なし';
  const repeated = stability(records);
  const done = reviews.filter(isReviewed);

  return `# 評価結果：${manifest.id}

${manifest.note ? `${manifest.note}\n\n` : ''}${table(
    ['生成した日時', ...SETUP_LABELS.map(([, label]) => label)],
    [[manifest.createdAt, ...SETUP_LABELS.map(([key]) => String(manifest[key]))]],
  )}

${new Set(records.map((r) => r.caseId)).size}ケース、${records.length}件。費用の合計：${spent}。

## 正解と比べた項目

正解は、公式サイトと公的機関で確かめたもの（[cases.ts](../../cases.ts)）。○ 正しい、△ 書いていない・未確認、× 誤り、－ 判定できない。
全部が○でも、聞いていないことの正しさは分からない。

${table(
    ['分類', '項目', '○', '△', '×', '－'],
    CHECK_IDS.map((id) => [
      GROUP_LABELS[CHECKS[id].group],
      CHECKS[id].label,
      ...OUTCOMES.map((outcome) => String(count(id, outcome))),
    ]),
  )}

### ケースごと

${table(
    ['ケース', ...CHECK_IDS.map((id) => CHECKS[id].label)],
    scores.map((s) => [nameOf(s), ...CHECK_IDS.map((id) => (s.checks[id] ? MARK[s.checks[id].outcome] : ''))]),
  )}

### ○ 以外の内容

${findings.join('\n') || 'なし'}
${screen}
## 数えた項目

文章の形と、APIの記録から数えたもの。正しさの証明ではない。

${table(
    ['分類', '項目', '中央値', '最小〜最大', '件数', '良い向き'],
    MEASURE_IDS.map((id) => {
      const { group, label, unit, better } = MEASURES[id];
      const values = numbers(scores.map((s) => s.measures[id]));
      return [
        GROUP_LABELS[group],
        label,
        format(median(values), unit),
        values.length ? `${format(values[0], unit)}〜${format(values.at(-1)!, unit)}` : '－',
        String(values.length),
        { higher: '高い', lower: '低い', neutral: '' }[better],
      ];
    }),
  )}

## 同じ条件をくり返したとき

${
  repeated.length === 0
    ? 'くり返しなし。揺れは測っていない。'
    : table(
        ['ケース', '回数', '開催日・開催地・受付状況', '出典の重なり'],
        repeated.map((s) => [
          s.caseId,
          String(s.repeats),
          s.sameFacts ? '同じ' : '**違う**',
          format(s.sharedSources, '%'),
        ]),
      )
}

## 人が確かめる項目

${
  done.length === 0
    ? 'まだ誰も確かめていない。`review.json` に記入して、もう一度採点すると、ここに出る。'
    : `${records.length}件のうち${done.length}件を確認済み。`
}

${table(
    ['分類', '項目', '良い', '悪い', '未確認', '確かめ方'],
    HUMAN_IDS.map((id) => {
      const answers = done.map((review) => review.answers[id].ok);
      const yes = answers.filter((ok) => ok === true).length;
      const no = answers.filter((ok) => ok === false).length;
      return [
        GROUP_LABELS[HUMAN[id].group],
        HUMAN[id].label,
        String(yes),
        String(no),
        String(records.length - yes - no),
        HUMAN[id].how,
      ];
    }),
  )}
`;
}

/** The result page's values from the race database, judged apart from the text. Empty for older runs. */
function renderScreen(scores: Score[]): string {
  const shown = scores.filter((s) => s.screen);
  if (shown.length === 0) return '';
  const count = (id: (typeof SCREEN_IDS)[number], outcome: Outcome) =>
    shown.filter((s) => s.screen?.[id]?.outcome === outcome).length;
  const fromRecord = (id: (typeof SCREEN_IDS)[number]) =>
    shown.filter((s) => s.screen?.[id]?.outcome === 'correct' && s.screen[id]!.from === 'record').length;
  const findings = shown.flatMap((score) =>
    SCREEN_IDS.flatMap((id) => {
      const check = score.screen?.[id];
      return check && check.outcome !== 'correct'
        ? [`- ${MARK[check.outcome]} ${nameOf(score)}「${SCREEN[id].label}」${check.detail}`]
        : [];
    }),
  );
  return `
## 結果画面に出る大会情報

上と同じ正解を、生成した文章ではなく、結果画面が大会データベースの記録から出す値と比べたもの（[lib/race-facts.ts](../../../lib/race-facts.ts)）。
「うち記録から」は、○のうち記録の確認済みの値を出したもの。残りの○は、記録に確かな値が無く、検索の結果を出したもの。
記録を持たない生成結果（Phase 7E まで）は、生成のときに渡した記録から、いまの表示の決まりで計算した。Phase 7E の記録には、開催日とエントリー状況の値が入っていないため、この2つは検索の結果になる。

${table(
    ['項目', '○', 'うち記録から', '△', '×', '－'],
    SCREEN_IDS.map((id) => [
      SCREEN[id].label,
      String(count(id, 'correct')),
      String(fromRecord(id)),
      ...OUTCOMES.filter((outcome) => outcome !== 'correct').map((outcome) => String(count(id, outcome))),
    ]),
  )}

${table(
    ['ケース', ...SCREEN_IDS.map((id) => SCREEN[id].label)],
    shown.map((s) => [nameOf(s), ...SCREEN_IDS.map((id) => (s.screen?.[id] ? MARK[s.screen[id]!.outcome] : ''))]),
  )}

${findings.join('\n') || '○ 以外なし'}
`;
}

/* ---------- Before and after ---------- */

export interface Change {
  key: string;
  better: boolean;
  text: string;
}

const RANK: Record<Outcome, number> = { correct: 2, missing: 1, wrong: 0, skipped: -1 };

export function compareRuns(before: Run, after: Run) {
  const index = (scores: Score[]) => new Map(scores.map((s) => [nameOf(s), s]));
  const [old, next] = [index(scoreRun(before)), index(scoreRun(after))];
  const shared = [...old.keys()].filter((key) => next.has(key));
  const pairs = shared.map((key) => ({ key, a: old.get(key)!, b: next.get(key)! }));

  const changes: Change[] = pairs.flatMap(({ key, a, b }) => [
    ...(Boolean(a.error) !== Boolean(b.error)
      ? [{ key, better: Boolean(a.error), text: b.error ? `生成できなくなった（${b.error}）` : '生成できるようになった' }]
      : []),
    ...CHECK_IDS.flatMap((id) => {
      const [x, y] = [a.checks[id], b.checks[id]];
      // An answer that expired in between says nothing about the plan.
      if (!x || !y || [x.outcome, y.outcome].includes('skipped') || x.outcome === y.outcome) return [];
      const text = `「${CHECKS[id].label}」${MARK[x.outcome]} → ${MARK[y.outcome]}（${y.detail}）`;
      return [{ key, better: RANK[y.outcome] > RANK[x.outcome], text }];
    }),
    ...SCREEN_IDS.flatMap((id) => {
      const [x, y] = [a.screen?.[id], b.screen?.[id]];
      if (!x || !y || [x.outcome, y.outcome].includes('skipped') || x.outcome === y.outcome) return [];
      const text = `画面の「${SCREEN[id].label}」${MARK[x.outcome]} → ${MARK[y.outcome]}（${y.detail}）`;
      return [{ key, better: RANK[y.outcome] > RANK[x.outcome], text }];
    }),
  ]);

  const measures = MEASURE_IDS.map((id) => {
    const both = pairs
      .map(({ a, b }) => [a.measures[id], b.measures[id]])
      .filter((pair): pair is [number, number] => pair[0] !== null && pair[1] !== null);
    const sign = { higher: 1, lower: -1, neutral: 0 }[MEASURES[id].better];
    const step = both.map(([x, y]) => Math.sign(y - x) * sign);
    return {
      id,
      cases: both.length,
      before: median(both.map(([x]) => x)),
      after: median(both.map(([, y]) => y)),
      better: step.filter((s) => s > 0).length,
      worse: step.filter((s) => s < 0).length,
    };
  });

  return {
    shared,
    onlyBefore: [...old.keys()].filter((key) => !next.has(key)),
    onlyAfter: [...next.keys()].filter((key) => !old.has(key)),
    setup: SETUP_LABELS.filter(([key]) => key !== 'commit' && before.manifest[key] !== after.manifest[key]),
    changes,
    measures,
  };
}

export function renderComparison(before: Run, after: Run): string {
  const { shared, onlyBefore, onlyAfter, setup, changes, measures } = compareRuns(before, after);
  const list = (better: boolean) =>
    changes.filter((c) => c.better === better).map((c) => `- ${c.key} ${c.text}`).join('\n') || 'なし';
  const left = [...onlyBefore, ...onlyAfter];

  return `# 比較：${before.manifest.id} → ${after.manifest.id}

両方にある ${shared.length}件だけを比べた。${left.length ? `片方にしかない${left.length}件は外した（${left.join('、')}）。` : ''}

## 違う設定

${setup.map(([key, label]) => `- ${label}：${before.manifest[key]} → ${after.manifest[key]}`).join('\n') || 'なし。差があれば、生成ごとの揺れ。'}
${setup.length > 1 ? '\n**違いが2つ以上ある。どれが効いたかは、この比較だけでは分からない。**\n' : ''}
## 悪くなった項目

${list(false)}

## 良くなった項目

${list(true)}

## 数えた項目

同じ条件でも、生成のたびに値は揺れる。中央値の差だけでなく、良くなった件数と悪くなった件数を見る。

${table(
    ['項目', '前', '後', '良くなった', '悪くなった', '比べた件数'],
    measures
      .filter(({ cases }) => cases > 0)
      .map(({ id, before: x, after: y, better, worse, cases }) => {
        const { label, unit } = MEASURES[id as MeasureId];
        const judged = MEASURES[id].better !== 'neutral';
        return [
          label,
          format(x, unit),
          format(y, unit),
          judged ? String(better) : '－',
          judged ? String(worse) : '－',
          String(cases),
        ];
      }),
  )}
`;
}
