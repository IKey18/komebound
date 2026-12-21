import { existsSync, readFileSync } from 'fs';
import { todayInJapan } from '../lib/day';
import { raceContext } from '../lib/race-data/context';
import { RaceRecord } from '../lib/race-data/schema';
import { readRaceFiles, writeIndex, writeRace } from './files';
import { applyImport, planImport, undoImport } from './import';
import { checkLinks, LINK_STATES, linksOf, LinkState } from './links';
import { Change } from './merge';
import { REASONS, review, ReviewItem } from './review';
import { checkRaces, Problem } from './rules';

/** Started by scripts/races.mjs; docs/RACE_DATA_SPEC.md says how to use it. */

const HELP = `大会データの管理（docs/RACE_DATA_SPEC.md）

  npm run races check                  誤りと、人が見たほうがよい点を探す
  npm run races review [all]           次に確認する情報の一覧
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

function reviewList([all]: string[]) {
  const items = review(load(), today());
  const groups = Map.groupBy(items, (i) => i.reason);
  if (items.length === 0) return console.log('確認する情報は無い');
  console.log([...groups].map(([reason, list]) => `${REASONS[reason]}：${list.length}件`).join('\n'));
  const line = ({ race, what, url, checkedOn, raceDay }: ReviewItem) =>
    `  ${race}  ${what}${raceDay ? `（開催 ${raceDay}）` : ''}${checkedOn ? `［${checkedOn}確認］` : ''}\n    ${url}`;
  const limit = all === 'all' ? Infinity : 5;
  for (const [reason, list] of groups) {
    console.log(`\n■ ${REASONS[reason]}`);
    console.log(list.slice(0, limit).map(line).join('\n'));
    if (list.length > limit) console.log(`  ほか${list.length - limit}件（npm run races review all）`);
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
  if (!words.includes('ok')) return console.log('まだ書き込んでいない。よければ末尾に ok を付けて実行する');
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
