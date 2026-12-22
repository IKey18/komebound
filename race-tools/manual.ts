import { raceContext } from '../lib/race-data/context';
import { sourceKind } from '../lib/race-data/facts';
import { Day, RaceRecord } from '../lib/race-data/schema';
import { isPopular } from './schedule';

/**
 * What only a third party has told us, as a table for somebody with a browser. Several
 * organisers do not let programs read their sites, so nothing but a person can confirm these.
 */
const pressing = (items: { key: string }[]) => items.some((i) => i.key === 'dates' || i.key === 'registration');

export function handChecks(races: RaceRecord[], today: Day): { text: string; races: number; facts: number } {
  const rows = races
    .filter((race) => !race.ended)
    .map((race) => {
      const context = raceContext(race, today);
      const items = context.items.filter((i) => i.source && sourceKind(i.source, race) === 'third-party');
      return { race, items, day: context.values?.dates?.start ?? '9', official: context.edition?.pages?.race ?? race.website };
    })
    .filter(({ items }) => items.length > 0)
    // Days and entries first: a wrong airport does less harm.
    .sort((a, b) => Number(pressing(b.items)) - Number(pressing(a.items)) || Number(isPopular(b.race)) - Number(isPopular(a.race)) || a.day.localeCompare(b.day) || a.race.id.localeCompare(b.race.id));
  const cell = (text: string) => text.replace(/\|/g, '／').replace(/\s+/g, ' ');
  const text = [
    '# 公式で確かめる項目',
    '',
    `${today} 時点。第三者の情報しか無い項目を、人がブラウザで公式ページを開いて確かめるための表。`,
    '',
    '- 同じ内容だった：`npm run races seen <id> fields=<項目> official=<見たページのURL> ok`',
    '- 違っていた：正しい値を取込ファイルに書き、`npm run races import <file> replace=<項目> ok`',
    '',
    ...rows.flatMap(({ race, items, official }) => [
      `## ${race.name}（${race.id}）`,
      '',
      `公式：<${official}>`,
      '',
      '| 項目 | いまの値 | 情報源 |',
      '|---|---|---|',
      ...items.map((i) => `| ${i.label} | ${cell(i.text)} | <${i.source}> |`),
      '',
    ]),
  ].join('\n');
  return { text, races: rows.length, facts: rows.reduce((n, r) => n + r.items.length, 0) };
}
