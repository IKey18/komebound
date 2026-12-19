import Anthropic from '@anthropic-ai/sdk';
import { execFileSync } from 'child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { todayInJapan } from '../lib/day';
import { generationLimits } from '../lib/generation-limits';
import { CASES, EvalCase } from './cases';
import { recordCase } from './generate';
import { currentSetup, RunManifest, RunRecord } from './record';
import { emptyReview, renderComparison, renderRun, Review, Run } from './report';

/**
 * Started by scripts/eval.mjs; docs/EVALUATION.md says how to use it. Only `paid` reaches the
 * API, and only `npm run eval:paid` hands it a key.
 */

/** New runs; not committed. A run worth keeping is moved to BASELINES. */
const RUNS = 'eval/runs';
const BASELINES = 'eval/baselines';

/** The six generations in baselines/2026-12-18-phase6 cost $0.061 to $0.062; a little on top for long ones. */
export const USD_PER_GENERATION = 0.065;
const DEFAULT_MAX_USD = 1;

/* ---------- Files ---------- */

const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, 'utf8')) as T;
const writeJson = (file: string, value: unknown) => writeFileSync(file, `${JSON.stringify(value, null, 1)}\n`);

/** A run by its name, or by its folder. */
function findRun(name: string): string {
  const folder = [name, path.join(RUNS, name), path.join(BASELINES, name)].find((f) =>
    existsSync(path.join(f, 'manifest.json')),
  );
  if (!folder) throw new Error(`${name} という結果はありません。一覧：npm run eval`);
  return folder;
}

export function loadRun(folder: string): Run {
  const reviews = path.join(folder, 'review.json');
  return {
    manifest: readJson<RunManifest>(path.join(folder, 'manifest.json')),
    records: readJson<RunRecord[]>(path.join(folder, 'records.json')),
    reviews: existsSync(reviews) ? readJson<Review[]>(reviews) : [],
  };
}

/** Writes report.md, and review.json the first time. Answers already given are never touched. */
function writeReport(folder: string): string {
  const run = loadRun(folder);
  const review = path.join(folder, 'review.json');
  if (!existsSync(review)) writeJson(review, run.records.filter((r) => r.briefing).map(emptyReview));
  const report = path.join(folder, 'report.md');
  writeFileSync(report, renderRun(run));
  return report;
}

const runsIn = (folder: string) =>
  existsSync(folder) ? readdirSync(folder).filter((name) => existsSync(path.join(folder, name, 'manifest.json'))) : [];

/* ---------- Commands ---------- */

/** Answers that may no longer be used: [case, fact, last good day]. */
export function expiredFacts(day: string, cases: EvalCase[] = CASES): [string, string, string][] {
  return cases.flatMap((test) =>
    Object.entries(test.facts)
      .map(([name, fact]): [string, string, string] => [test.id, name, fact.goodUntil ?? test.goodUntil])
      .filter(([, , until]) => day > until),
  );
}

function overview() {
  const expired = expiredFacts(todayInJapan(new Date()));
  console.log(`ケース ${CASES.length}件：`);
  for (const { id, purpose, checkedOn } of CASES) console.log(`  ${id.padEnd(30)}${purpose}（${checkedOn}確認）`);
  console.log(
    expired.length === 0
      ? '\n期限切れの正解：なし'
      : `\n期限切れの正解（採点しない。公式で確かめて cases.ts を更新）：\n${expired
          .map(([id, fact, until]) => `  ${id} の ${fact}（${until}まで）`)
          .join('\n')}`,
  );
  console.log(`\n結果：\n${[...runsIn(BASELINES), ...runsIn(RUNS)].map((name) => `  ${name}`).join('\n') || '  なし'}`);
  console.log('\n無料： npm run eval score 結果の名前 ／ npm run eval compare 前 後');
  console.log(`有料： npm run eval:paid（1件 約$${USD_PER_GENERATION}。件数と費用を表示するだけで、ok を付けるまで生成しない）`);
}

function commitName(): string {
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  try {
    return git('rev-parse', '--short', 'HEAD') + (git('status', '--porcelain') ? '+' : '');
  } catch {
    return 'unknown';
  }
}

/** `ok cases=a,b repeat=2 max=0.5 note=…`. Plain words, because PowerShell drops npm's `--`. */
export function paidPlan(args: string[]) {
  const options = new Map(args.map((arg) => [arg.split('=')[0], arg.split('=').slice(1).join('=')]));
  const unknown = [...options.keys()].filter((key) => !['ok', 'cases', 'repeat', 'max', 'note'].includes(key));
  if (unknown.length) throw new Error(`分からない指定：${unknown.join('、')}`);

  const ids = options.get('cases')?.split(',').filter(Boolean) ?? CASES.map(({ id }) => id);
  const missing = ids.filter((id) => !CASES.some((test) => test.id === id));
  if (missing.length) throw new Error(`ケースがありません：${missing.join('、')}`);

  const repeat = Number(options.get('repeat') ?? 1);
  if (!Number.isInteger(repeat) || repeat < 1 || repeat > 5) throw new Error('repeat は1〜5');
  const maxUsd = Number(options.get('max') ?? DEFAULT_MAX_USD);
  if (!(maxUsd > 0)) throw new Error('max は0より大きい金額（ドル）');

  const jobs = Array.from({ length: repeat }, (_, i) =>
    CASES.filter(({ id }) => ids.includes(id)).map((test) => ({ test, repeat: i + 1 })),
  ).flat();
  return { jobs, maxUsd, estimate: jobs.length * USD_PER_GENERATION, confirmed: options.has('ok'), note: options.get('note') };
}

async function paid(args: string[]) {
  if (process.env.CI) throw new Error('CIでは有料の評価を実行しません');
  const { jobs, maxUsd, estimate, confirmed, note } = paidPlan(args);
  console.log(`生成 ${jobs.length}件、見込み $${estimate.toFixed(2)}、打ち切り $${maxUsd.toFixed(2)}`);
  if (!confirmed) {
    console.log('まだ何も生成していません。実行するには、最後に ok を付けてください。');
    return;
  }
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('.env.local に ANTHROPIC_API_KEY がありません');

  const createdAt = new Date().toISOString();
  const setup = currentSetup();
  const id = `${createdAt.slice(0, 16).replace(/[-:]/g, '').replace('T', '-')}-${setup.promptHash.slice(0, 6)}`;
  const folder = path.join(RUNS, id);
  mkdirSync(folder, { recursive: true });
  const manifest: RunManifest = { id, createdAt, ...setup, commit: commitName(), note };
  writeJson(path.join(folder, 'manifest.json'), manifest);

  const client = new Anthropic({ maxRetries: 5 });
  const timeoutMs = generationLimits().timeoutSeconds * 1000;
  const records: RunRecord[] = [];
  let spent = 0;
  for (const { test, repeat } of jobs) {
    if (spent + USD_PER_GENERATION > maxUsd) {
      console.log(`打ち切り額に近づいたので止めます（ここまで $${spent.toFixed(3)}）`);
      break;
    }
    const record = await recordCase(client, test, repeat, timeoutMs);
    records.push(record);
    spent += record.usage?.usd ?? 0;
    writeJson(path.join(folder, 'records.json'), records); // after each one: nothing paid for is lost
    console.log(`${test.id} #${repeat} ${record.error ?? 'ok'} ${Math.round(record.seconds!)}秒 合計$${spent.toFixed(3)}`);
    if (records.length >= 2 && records.slice(-2).every((r) => r.error)) {
      console.log('2件続けて失敗したので止めます');
      break;
    }
  }
  if (records.length) console.log(writeReport(folder));
}

export async function main([command, ...args]: string[]) {
  if (!command) overview();
  else if (command === 'score' && args.length === 1) console.log(writeReport(findRun(args[0])));
  else if (command === 'compare' && args.length === 2) {
    const [before, after] = args.map((name) => loadRun(findRun(name)));
    console.log(renderComparison(before, after));
  } else if (command === 'paid') await paid(args);
  else throw new Error('使い方：npm run eval ／ npm run eval score 名前 ／ npm run eval compare 前 後 ／ npm run eval:paid');
}
