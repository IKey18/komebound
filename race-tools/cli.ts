import { existsSync, readFileSync, writeFileSync } from 'fs';
import { todayInJapan } from '../lib/day';
import { raceContext } from '../lib/race-data/context';
import { RaceRecord } from '../lib/race-data/schema';
import { readRaceFiles, writeIndex, writeRace } from './files';
import { applyImport, ImportPlan, planImport, undoImport } from './import';
import { checkLinks, LINK_STATES, linksOf, LinkState } from './links';
import { Change } from './merge';
import { handChecks } from './manual';
import { byPage, REASONS, review, ReviewItem } from './review';
import { checkRaces, Problem } from './rules';
import { seenPatch } from './seen';
import { MINUTES, workload } from './workload';

/** Started by scripts/races.mjs; docs/RACE_DATA_SPEC.md says how to use it. */

const HELP = `大会データの管理（docs/RACE_DATA_SPEC.md）

  npm run races check                  誤りと、人が見たほうがよい点を探す
  npm run races review [件数]          先に見るページ。急ぐ順（既定は10ページ）
  npm run races review all             確認する情報のすべて。理由ごと
  npm run races manual <file.md>       第三者の情報しか無い項目を、人が公式で確かめるための表にする
  npm run races seen <id …>            見に行って、変わっていなかったと記録する（書き込まない）
  npm run races seen <id …> ok         記録する
        fields=<項目,…>    basics・dates・registration・fee・cutoff など。既定はすべて
        page=<URL>         そのページで読んだ項目だけ。id を省くと全大会
        official=<URL>     同じ内容を公式のページで確かめた。第三者の情報は確認済みになる
  npm run races workload               確認にかかる月あたりの作業量の試算
  npm run races show <id>              1大会の内容を、信頼度つきで表示
  npm run races import <file>          取り込むとどう変わるかを見る（書き込まない）
  npm run races import <file> ok       取り込む
        replace=<項目,…>   いまの値より取込ファイルを優先する項目
        distinct=<id,…>    似た大会があっても、別の大会として足すid
  npm run races undo                   最後の取込を元に戻す
  npm run races links                  リンク確認の対象を数える（アクセスしない）
  npm run races links run [id …]       リンクを実際に確認する
  npm run races build                  data/races を手で直した後に、一覧ファイルを作り直す`;

const COMMANDS: Record<string, (args: string[]) => void | Promise<void>> = {
  check,
  review: reviewList,
  manual,
  seen,
  workload: workloadTable,
  show,
  import: importFile,
  undo,
  links,
  build,
};

export async function main([command, ...args]: string[]) {
  if (!command) return console.log(HELP);
  if (!Object.hasOwn(COMMANDS, command)) throw new Error(`知らないコマンド：${command}\n\n${HELP}`);
  await COMMANDS[command](args);
}

const today = () => todayInJapan(new Date());

/** All races, or an error when a file cannot be used. */
function load(): RaceRecord[] {
  const { races, problems } = checkRaces(readRaceFiles(), today());
  const errors = problems.filter((p) => p.level === 'error');
  if (errors.length > 0) throw new Error(`データに誤りが${errors.length}件ある。npm run races check で確かめる`);
  return races;
}

const print = (problems: Problem[]) => {
  for (const { race, at, message } of problems) console.log(`  ${race}  ${at}\n    ${message}`);
};

function check() {
  const { races, problems } = checkRaces(readRaceFiles(), today());
  const of = (level: Problem['level']) => problems.filter((p) => p.level === level);
  console.log(`${races.length}大会（終了 ${races.filter((r) => r.ended).length}）、開催年 ${races.flatMap((r) => r.editions).length}件`);
  if (of('error').length > 0) {
    console.log(`\n誤り ${of('error').length}件：`);
    print(of('error'));
    process.exitCode = 1;
  }
  if (of('warning').length > 0) {
    console.log(`\n人が確かめる点 ${of('warning').length}件：`);
    print(of('warning'));
  }
  if (problems.length === 0) console.log('誤りも、確かめる点も無い');
}

const itemLine = ({ race, what, checkedOn, raceDay }: ReviewItem) =>
  `${race}  ${what}${raceDay ? `（開催 ${raceDay}）` : ''}${checkedOn ? `［${checkedOn}確認］` : ''}`;

function reviewList([how = '10']: string[]) {
  const items = review(load(), today());
  if (items.length === 0) return console.log('確認する情報は無い');
  const groups = Map.groupBy(items, (i) => i.reason);
  const pages = byPage(items);
  console.log([...groups].map(([reason, list]) => `${REASONS[reason]}：${list.length}件`).join('\n'));
  if (how === 'all') {
    for (const [reason, list] of groups) {
      console.log(`\n■ ${REASONS[reason]}\n${list.map((i) => `  ${itemLine(i)}\n    ${i.url}`).join('\n')}`);
    }
    return;
  }
  const limit = Number(how);
  if (!Number.isInteger(limit) || limit < 1) throw new Error(`件数か all を書く：${how}`);
  console.log(`\n先に見るページ（全${pages.length}ページのうち${Math.min(limit, pages.length)}）`);
  for (const [n, page] of pages.slice(0, limit).entries()) {
    console.log(`\n${n + 1}. ${page.url}`);
    for (const item of page.items.slice(0, 8)) console.log(`   ${REASONS[item.reason]}：${itemLine(item)}`);
    if (page.items.length > 8) console.log(`   ほか${page.items.length - 8}件`);
  }
}

function manual([file]: string[]) {
  if (!file) throw new Error('書き出すファイル名が要る（例：checks.md）');
  const { text, races, facts } = handChecks(load(), today());
  writeFileSync(file, text);
  console.log(`${races}大会の${facts}項目を ${file} に書いた`);
}

function seen(args: string[]) {
  const option = (name: string) => args.find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1);
  const unknown = args.filter((a) => a.includes('=') && !/^(fields|page|official)=./.test(a));
  if (unknown.length > 0) throw new Error(`知らない指定：${unknown.join(' ')}`);
  const ids = args.filter((a) => !a.includes('=') && a !== 'ok');
  const [fields, page, official] = ['fields', 'page', 'official'].map(option);
  if (ids.length === 0 && !page) throw new Error('大会の id か page=<URL> が要る');
  const now = new Date();
  const races = load();
  const missing = ids.filter((id) => !races.some((r) => r.id === id));
  if (missing.length > 0) throw new Error(`無い大会：${missing.join(', ')}`);
  const patches = races
    .filter((r) => !r.ended && (ids.length === 0 || ids.includes(r.id)))
    .flatMap((r) => seenPatch(r, todayInJapan(now), { fields: fields ? new Set(fields.split(',')) : undefined, page, official }) ?? []);
  if (patches.length === 0) return console.log('当てはまる項目が無い');
  const plan = planImport('seen.json', JSON.stringify(patches), readRaceFiles(), todayInJapan(now));
  apply(plan, 'seen.json', now, args.includes('ok'));
}

function workloadTable() {
  const races = load();
  console.log(`前提：既知のページを1つ見直すのに${MINUTES.recheck}分、次の開催年の入力に${MINUTES.newEdition}分。1年を週ごとに計算した月平均\n`);
  for (const [policy, name] of [['schedule', 'いまの間隔（開催日とエントリー状況で変える）'], ['fixed', '参加受付は30日、日程は90日ごとに全大会']] as const) {
    console.log(name);
    for (const count of [300, 500, 1000]) {
      const w = workload(races, count, today(), policy);
      console.log(`  ${count}大会：見直し ${w.rechecks}ページ、次の開催年 ${w.newEditions}大会、約${Math.round(w.minutes / 60)}時間`);
    }
  }
}

const TRUST = { confirmed: '○', none: '無', verify: '要確認', conflict: '食い違い', unknown: '未確認' };

function show([id]: string[]) {
  const race = load().find((r) => r.id === id);
  if (!race) throw new Error(`${id ?? ''} という大会は無い`);
  const c = raceContext(race, today());
  console.log(`${c.name}（${c.nameJa}）  ${c.place.city}, ${c.place.country}  例年${c.usualMonth}月`);
  console.log(c.events.map((e) => `  ${e.name}：${e.format}${e.distanceKm ? ` ${e.distanceKm}km` : ''}${e.divisions ? `（${e.divisions.join('・')}）` : ''}`).join('\n'));
  if (c.ended) return console.log(`終了：${c.ended.note}\n  ${c.ended.source}（${c.ended.checkedOn}確認）`);
  console.log(c.edition ? `\n${c.edition.year}年大会` : '\n次の開催年の情報が無い');
  for (const item of c.items) {
    console.log(`  [${TRUST[item.trust]}] ${item.label}：${item.text || '―'}${item.reason ? `（${item.reason}）` : ''}`);
    for (const claim of item.claims ?? []) console.log(`      ${claim.text}  ${claim.source}（${claim.checkedOn}）`);
    if (item.source) console.log(`      ${item.source}（${item.checkedOn}）`);
  }
}

/* ---------- Import ---------- */

const MARKS: Record<Change['kind'], string> = {
  add: '＋追加',
  update: '～変更',
  recheck: '✓再確認',
  conflict: '！食い違い',
  kept: '×見送り',
};

/** A value on one line; a fact as its value and source. */
function brief(value: unknown): string {
  if (typeof value !== 'object' || value === null) return String(value);
  const fact = value as { status?: string; value?: unknown; source?: string; checkedOn?: string };
  if (!fact.status) return JSON.stringify(value);
  const from = fact.source ? `  ${fact.source}（${fact.checkedOn}）` : '';
  return `[${fact.status}] ${fact.value === undefined ? '' : JSON.stringify(fact.value)}${from}`;
}

function importFile([file, ...words]: string[]) {
  if (!file || !existsSync(file)) throw new Error(`ファイルが無い：${file ?? ''}`);
  const option = (name: string) =>
    new Set(words.filter((w) => w.startsWith(`${name}=`)).flatMap((w) => w.slice(name.length + 1).split(',').filter(Boolean)));
  const unknown = words.filter((w) => w !== 'ok' && !/^(replace|distinct)=./.test(w));
  if (unknown.length > 0) throw new Error(`知らない指定：${unknown.join(' ')}`);

  const now = new Date();
  const plan = planImport(file, readFileSync(file, 'utf8'), readRaceFiles(), todayInJapan(now), {
    replace: option('replace'),
    distinct: option('distinct'),
  });
  apply(plan, file, now, words.includes('ok'));
}

/** Shows what an import changes, and writes it when told to. */
function apply(plan: ImportPlan, file: string, now: Date, ok: boolean) {
  for (const [race, changes] of Map.groupBy(plan.changes, (c) => c.race)) {
    console.log(`\n${race}`);
    for (const { kind, at, before, after, reason } of changes) {
      console.log(`  ${MARKS[kind]} ${at || '新しい大会'}`);
      if (kind === 'add' && !at) continue;
      if (before !== undefined) console.log(`      いま　：${brief(before)}`);
      console.log(`      取込　：${brief(after)}`);
      if (reason) console.log(`      理由　：${reason}`);
    }
  }
  const count = (kind: Change['kind']) => plan.changes.filter((c) => c.kind === kind).length;
  console.log(
    `\n書き込む大会 ${plan.records.length}件（追加 ${count('add')}、変更 ${count('update')}、再確認 ${count('recheck')}、食い違い ${count('conflict')}、見送り ${count('kept')}）`,
  );
  if (plan.warnings.length > 0) {
    console.log(`\n人が確かめる点 ${plan.warnings.length}件：`);
    print(plan.warnings);
  }
  if (plan.errors.length > 0) {
    throw new Error(`\n誤り ${plan.errors.length}件。何も書き込まない：\n${plan.errors.map((e) => `  ${e}`).join('\n')}`);
  }
  if (plan.records.length === 0) return console.log('変わるものは無い');
  if (!ok) return console.log('まだ書き込んでいない。よければ末尾に ok を付けて実行する');
  applyImport(plan, file, now);
  console.log('書き込んだ。元に戻すときは npm run races undo');
}

function undo() {
  const done = undoImport();
  if (!done) return console.log('元に戻せる取込は無い');
  const { log, edited } = done;
  if (edited.length > 0) {
    throw new Error(`取込の後に手で直した大会があるので戻さない：${edited.join(', ')}\ngit diff data/races で確かめる`);
  }
  console.log(`${log.at} の取込（${log.file}）を元に戻した：${Object.keys(log.races).length}大会`);
}

/* ---------- Links and files ---------- */

async function links([run, ...ids]: string[]) {
  const races = load().filter((r) => ids.length === 0 || ids.includes(r.id));
  const found = linksOf(races);
  const hosts = new Set([...found.keys()].map((url) => new URL(url).host));
  console.log(`${races.length}大会、${found.size}アドレス、${hosts.size}サイト`);
  if (run !== 'run') return console.log('実際に確認するには npm run races links run [id …]。1サイトあたり毎秒1回まで');
  const results = await checkLinks(found, ({ state, url }) => state === 'ok' || console.log(`  ${state}  ${url}`));
  const groups = Map.groupBy(results, (r) => r.state);
  for (const state of Object.keys(LINK_STATES) as LinkState[]) {
    const list = groups.get(state) ?? [];
    console.log(`\n■ ${LINK_STATES[state]}：${list.length}件`);
    if (state !== 'ok') for (const r of list) console.log(`  ${r.url}\n    ${r.detail}  ${r.races.join(', ')}`);
  }
}

function build() {
  const races = load();
  for (const race of races) writeRace(race);
  writeIndex(races);
  console.log(`${races.length}大会のファイルを整え、data/race-index.json と data/race-photos.json を作り直した`);
}
