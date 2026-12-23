import { CONDITION_KEYS } from '../race-facts';
import type { ContextItem, RaceContext, Trust } from './context';
import { EDITION_STATES } from './facts';
import type { TopicId } from './schema';

/**
 * What the directory knows about a race, written for the model that drafts the plan. The rules
 * are those of docs/RACE_DATA_SPEC.md §12: a confirmed item is stated with its date, a missing
 * one is "not known" and never "not needed". Pure, so that tests can read every word.
 */

const MARK: Record<Trust, string> = {
  confirmed: '確認済み',
  none: 'なし',
  verify: '要再確認',
  conflict: '食い違い',
  unknown: '未確認',
};

export const RACE_RECORD_RULES = `## 記録の扱い
- 【確認済み】確認日に公式ページで読んだ内容。そのまま使う。本文に書くときは「公式サイトで確認（2026-12-18時点）」のように確認日を添える。検索で確認日より新しい公式の発表を見つけたときだけ新しい方を書き、変わったことを書く
- 【なし】要件が無いこと、または公式に未発表であることを確かめた。「不要」「未発表」と書いてよい。未発表の日付を推定して書かない
- 【要再確認】値はあるが、理由のとおり確かめ直しが要る。検索で確かめる。確かめられなければ、値に「公式で要確認」を添えて書く
- 【食い違い】情報源によって内容が違う。両方を示し、どちらかに決めない
- 【未確認】まだ誰も確かめていない。検索で見つからなければ「確認できていない」と書く（大会に出るための条件は、最後の「本文に書く大会の参加条件」のとおり）。「不要」「なし」とは書かない
- 【確認済み】の項目を検索し直す必要はない。検索は【要再確認】【未確認】の項目（大会に出るための条件を除く）と、ほかのセクションに使う
- 大会に出るための条件（出場資格・競技ライセンス・健康診断書・必要書類・必携装備・制限時間）は、最後の「本文に書く大会の参加条件」のとおりに書く
- 本文では、この記録を「記録」「データベース」「KomeBound」と呼ばない。読む人には大会のタイム記録と紛らわしい。出典は「公式サイトで確認（2026-12-18時点）」、未確認の項目は「確認できていない」と書く
- 記録の出典URLは、その内容を書いたセクションの sources に入れてよい`;

/**
 * Shown on the page straight from the record, and not given to the model yet: what they do to the
 * length and the wording of a plan has not been measured (docs/PHASE_7F2_REPORT.md §11).
 */
const PAGE_ONLY: readonly string[] = ['startFinish', 'transition', 'bags', 'access', 'stay', 'rental'] satisfies TopicId[];

function itemLine(item: ContextItem): string {
  const head = `- ${item.label}【${MARK[item.trust]}${item.checkedOn ? `・${item.checkedOn}確認` : ''}】`;
  if (item.trust === 'unknown') return head;
  if (item.trust === 'conflict') {
    const claims = (item.claims ?? []).map((c) => `「${c.text}」（出典：${c.source}、${c.checkedOn}確認）`);
    return `${head}${claims.join(' と ')}`;
  }
  const reason = item.trust === 'verify' && item.reason ? `（理由：${item.reason}）` : '';
  const source = item.source ? `（出典：${item.source}）` : '';
  return `${head}${item.text}${reason}${source}`;
}

function eventText({ name, format, distanceKm, climbM, divisions }: RaceContext['events'][number]): string {
  const size = [distanceKm && `${distanceKm}km`, climbM && `累積標高${climbM}m`].filter(Boolean).join('・');
  // "フルディスタンス（フルディスタンス、226km）" says it twice.
  const parts = [format !== name && format, size, divisions?.length ? `部門：${divisions.join('・')}` : ''].filter(Boolean);
  return `${name}（${parts.join('、')}）`;
}

function editionLine(context: RaceContext): string {
  const { edition } = context;
  if (!edition) return '- 次の開催：記録なし。公式の発表を検索で確かめる';
  return `- 次の開催：${edition.year}年「${edition.name}」（${EDITION_STATES[edition.state]}）`;
}

export function raceRecordPrompt(context: RaceContext): string {
  const lines = [
    '# KomeBoundの大会データベースの記録',
    '',
    `「${context.name}」について、KomeBoundが大会の公式ページなどで確かめて記録している情報です。利用者の入力ではありません。`,
    '遠征条件の大会名が、この記録とは別の大会（別の距離・別の開催地・別のシリーズ）を指している場合は、この記録を使わないでください。',
    '',
    RACE_RECORD_RULES,
    '',
    '## 大会',
    `- 名前：${context.name}（${context.nameJa}）`,
    ...(context.otherNames.length ? [`- 別名・以前の名称：${context.otherNames.join('、')}`] : []),
    ...(context.series.length ? [`- シリーズ：${context.series.join('、')}`] : []),
    `- 種目：${context.events.map(eventText).join('、')}`,
    `- 開催地：${context.place.city}, ${context.place.country}（${context.place.cityJa}）、例年${context.usualMonth}月`,
  ];

  if (context.ended) {
    const { note, source, checkedOn } = context.ended;
    lines.push(
      '',
      '## この大会は開催を終了している',
      `${note}（出典：${source}、${checkedOn}確認）`,
      'raceMeta の registrationStatus は "completed" にし、raceDate は書かない。accommodation の最初の行に、開催を終了したことを書く。次回があるようには書かない。',
    );
  } else {
    lines.push(editionLine(context));
    if (context.previousYear) lines.push(`- 前回：${context.previousYear}年`);
  }

  if (context.officialUrls.length) lines.push(`- 公式ページ：${context.officialUrls.join(' / ')}`);

  const items = context.items.filter(({ key }) => !PAGE_ONLY.includes(key));
  if (items.length) {
    lines.push('', '## 記録している項目', ...items.map(itemLine));
  }
  if (!context.ended) lines.push(...conditionLines(context));
  return lines.join('\n');
}

/**
 * The page shows each condition from the record (lib/race-facts.ts), so the text adds what the
 * page cannot: what to do about it and by when. Asked condition by condition: in Phase 7E.1 a
 * general rule kept the text from copying the facts, but it then wrote no preparation either.
 * Conditions nobody has confirmed are not searched: the searched lines mixed in the rules of
 * another race in the same town, or a quote that was not on the cited page, right beside the
 * confirmed ones (docs/PHASE_7E1_REPORT.md §9). The page already marks them and links the official site.
 */
function conditionLines(context: RaceContext): string[] {
  const items = CONDITION_KEYS.flatMap((key) => context.items.filter((item) => item.key === key));
  if (items.length === 0) return [];
  const inVisa = items.filter((item) => item.key !== 'kit' && item.trust === 'confirmed');
  const kit = items.filter((item) => item.key === 'kit' && (item.trust === 'confirmed' || item.trust === 'none'));
  const head = (item: ContextItem): string => `- ${item.label}【${MARK[item.trust]}】：`;
  const lines = [
    '',
    '## 本文に書く大会の参加条件',
    '大会に出るための条件は、どれもプランの画面に、この記録から状態・確認日・出典つきで別に表示される。確認済みでない条件には、公式サイトへのリンクも出る。',
    '本文には、確認済みの条件に合わせた準備だけを書く。確認済みでない条件（未確認・要再確認・食い違い）は、検索せず、本文にも書かない。同じ地域の別の大会の規約と取り違えやすいため。',
  ];
  if (inVisa.length === 0) lines.push('visa に「**大会の参加条件**」の見出しは置かない。');
  else {
    lines.push(
      'visa の最後に「**大会の参加条件**」という見出しだけの行を置き、その下に、条件ごとに「・条件の名前：準備」の形で書く。ビザ・入国の行とは混ぜない。',
      ...inVisa.map((item) => `${head(item)}内容は書き写さず、それに合わせた準備を1行書く（何を、いつまでに）`),
    );
  }
  lines.push(...kit.map((item) => `${head(item)}equipment に、それに合わせた準備（何を用意し、どう運ぶか）を1行書く。内容は書き写さない`));
  return lines;
}
