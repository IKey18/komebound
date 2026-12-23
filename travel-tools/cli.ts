import { readFileSync } from 'fs';
import { parseDay, todayInJapan } from '../lib/day';
import { RACES } from '../lib/races';
import { findTravelRecord } from '../lib/travel-data/context';
import type { TravelItem } from '../lib/travel-data/context';
import { travelRecordOn } from '../lib/travel-facts';
import { checkLinks, LINK_STATES, LinkState } from '../race-tools/links';
import { indexText, readTravel, TravelData, writeTravel } from './files';
import { REASONS, reviewTravel } from './review';
import { checkTravel, Problem } from './rules';
import { markSeen, travelLinks } from './seen';

/** Started by scripts/travel.mjs; docs/TRAVEL_DATA_SPEC.md says how to use it. */

const HELP = `国・地域の渡航情報の管理（docs/TRAVEL_DATA_SPEC.md）

  npm run travel check                     誤りと、人が見たほうがよい点を探す
  npm run travel review [all]              次に確かめるもの。急ぐ順（all で全件）
  npm run travel show <国> [国籍] [日付]     その人に表示される内容（例：show Thailand 日本 2027-02-01）
  npm run travel seen page=<URL> [updated=<日付>] [ok]
                                           ページを読み直して、同じだったと記録する（ok が無ければ書き込まない）
  npm run travel links                     リンク確認の対象を数える（アクセスしない）
  npm run travel links run                 リンクを実際に確認する。1サイトあたり毎秒1回まで
  npm run travel build                     data/travel を手で直した後に、画面用の一覧を作り直す`;

const COMMANDS: Record<string, (args: string[]) => void | Promise<void>> = { check, review, show, seen, links, build };

export async function main([command, ...args]: string[]) {
  if (!command) return console.log(HELP);
  if (!Object.hasOwn(COMMANDS, command)) throw new Error(`知らないコマンド：${command}\n\n${HELP}`);
  await COMMANDS[command](args);
}

const today = () => todayInJapan(new Date());
const print = (problems: Problem[]) => problems.forEach(({ place, at, message }) => console.log(`  ${place}  ${at}\n    ${message}`));

/** The data, or an error when it has mistakes. */
function load(): TravelData {
  const data = readTravel();
  const errors = checkTravel(data, RACES, today()).filter((p) => p.level === 'error');
  if (errors.length > 0) throw new Error(`データに誤りが${errors.length}件ある。npm run travel check で確かめる`);
  return data;
}

function check() {
  const data = readTravel();
  const problems = checkTravel(data, RACES, today());
  const errors = problems.filter((p) => p.level === 'error');
  const warnings = problems.filter((p) => p.level === 'warning');
  console.log(`${data.places.length}の国・地域、決まり ${data.places.flatMap((p) => p.rules).length}件`);
  if (errors.length === 0 && readFileSync('data/travel-index.json', 'utf8').replaceAll('\r\n', '\n') !== indexText(data)) {
    errors.push({ level: 'error', place: '一覧', at: 'data/travel-index.json', message: '古い。npm run travel build で作り直す' });
  }
  if (errors.length > 0) {
    console.log(`\n誤り ${errors.length}件：`);
    print(errors);
    process.exitCode = 1;
  }
  if (warnings.length > 0) {
    console.log(`\n人が確かめる点 ${warnings.length}件：`);
    print(warnings);
  }
}

function review([how]: string[]) {
  const items = reviewTravel(load(), today());
  for (const [reason, list] of Map.groupBy(items, (i) => i.reason)) {
    console.log(`\n■ ${REASONS[reason]}：${list.length}件`);
    const shown = how === 'all' ? list : list.slice(0, 8);
    for (const { place, what, url, checkedOn } of shown) {
      console.log(`  ${place}  ${what}${checkedOn ? `［${checkedOn}確認］` : ''}${url ? `\n    ${url}` : ''}`);
    }
    if (shown.length < list.length) console.log(`  ほか${list.length - shown.length}件`);
  }
}

async function show([country, passport = '日本', day]: string[]) {
  load();
  const record = country && (await findTravelRecord({ country }, { passport, departureCountry: '日本' }, today()));
  if (!record) throw new Error(`${country ?? ''} という国のファイルは無い`);
  if (day && !parseDay(day)) throw new Error(`日付ではない：${day}`);
  const { nameJa, entry, customs, security, transit, advisory } = travelRecordOn(record, today(), day);
  const list = (title: string, items: TravelItem[]) => {
    console.log(`\n${title}`);
    if (items.length === 0) console.log('  確認していない');
    for (const i of items) {
      console.log(`  [${i.trust}] ${i.label}：${i.text || '―'}${i.reason ? `（${i.reason}）` : ''}${i.source ? `\n      ${i.source}（${i.checkedOn}）` : ''}`);
    }
  };
  console.log(`${nameJa}（${passport}の旅券${day ? `、${day}に渡航` : ''}）`);
  list('入国', entry);
  list('税関・検疫', customs);
  for (const { from, items } of security) list(`保安検査：${from}の空港`, items);
  for (const { via, items } of transit) list(`乗り継ぎ：${via}`, items);
  if (advisory) console.log(`\n危険情報\n  ${advisory.areas.map((a) => `レベル${a.level}：${a.area}`).join('\n  ') || '無し'}`);
}

function seen(args: string[]) {
  const option = (name: string) => args.find((a) => a.startsWith(`${name}=`))?.slice(name.length + 1);
  const [page, updated] = [option('page'), option('updated')];
  if (!page) throw new Error('page=<URL> が要る');
  if (updated && !parseDay(updated)) throw new Error(`日付ではない：${updated}`);
  const data = load();
  const touched = markSeen(data, page, today(), updated);
  if (touched.length === 0) return console.log('このページを出典にしている項目は無い');
  console.log(`${touched.join('、')} の確認日を ${today()} にする`);
  if (!args.includes('ok')) return console.log('まだ書き込んでいない。よければ末尾に ok を付けて実行する');
  writeTravel(data);
  console.log('書き込んだ');
}

async function links([run]: string[]) {
  const found = travelLinks(load());
  const hosts = new Set([...found.keys()].map((url) => new URL(url).host));
  console.log(`${found.size}アドレス、${hosts.size}サイト`);
  if (run !== 'run') return console.log('実際に確認するには npm run travel links run');
  const groups = Map.groupBy(await checkLinks(found), (r) => r.state);
  for (const state of Object.keys(LINK_STATES) as LinkState[]) {
    const list = groups.get(state) ?? [];
    console.log(`\n■ ${LINK_STATES[state]}：${list.length}件`);
    if (state !== 'ok') for (const r of list) console.log(`  ${r.url}\n    ${r.detail}  ${r.races.join('、')}`);
  }
}

function build() {
  const data = load();
  writeTravel(data);
  console.log(`${data.places.length}の国・地域から data/travel-index.json を作り直した`);
}
