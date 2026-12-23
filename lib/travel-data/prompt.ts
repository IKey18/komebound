import type { AdvisoryRecord, TravelItem, TravelRecord } from './context';

/**
 * What is on file about entering and leaving the country, written for the model that drafts the
 * plan. Only rules that fit this passport get here (lib/travel-data/context.ts). The page shows
 * them itself with their state, date and source, so the text adds the preparation.
 */

const MARK: Record<string, string> = { confirmed: '確認済み', none: 'なし', verify: '要再確認', unknown: '未確認' };

function line(item: TravelItem): string {
  const { label, trust, checkedOn, text, limits, window, fee, from, until, reason, source, athletes } = item;
  const head = `- ${label}【${MARK[trust] ?? '要再確認'}${checkedOn ? `・${checkedOn}確認` : ''}】`;
  if (trust === 'unknown') return head;
  const more = [
    limits && `対象：${limits}`,
    window && `時期：${window}`,
    fee && `費用：${fee}`,
    from && `${from}から`,
    until && `${until}まで`,
    trust === 'verify' && reason && `理由：${reason}`,
    source && `出典：${source}`,
  ].filter(Boolean);
  return `${head}${text}${more.length ? `（${more.join('、')}）` : ''}${athletes ? ` 補足：${athletes}` : ''}`;
}

function advisoryLine({ place, checkedOn, source, areas }: AdvisoryRecord): string {
  const from = `（${checkedOn}確認、出典：${source}）`;
  if (!place || place.basis === 'unclear') {
    return `- 開催地がどの地域に当たるかは確認できていない。国の中で出ているのは「${areas.map((a) => `レベル${a.level}：${a.area}`).join('」「')}」${from}`;
  }
  return place.level === 0
    ? `- 開催地に危険情報（レベル1以上）は出ていない${from}`
    : `- 開催地はレベル${place.level}（${place.area}）${from}`;
}

export function travelRecordPrompt(record: TravelRecord): string {
  const { nameJa, passport, entry, customs, security, transit, advisory, ownCountry } = record;
  const block = (title: string, items: TravelItem[]) => (items.length > 0 ? ['', `## ${title}`, ...items.map(line)] : []);
  return [
    '# KomeBoundの渡航情報',
    '',
    `${nameJa}への渡航について、公的機関のページなどで確かめて記録している情報です。${passport === 'その他' ? '国籍が分からないため、全員に当てはまる決まりだけ' : `${passport}の普通旅券で、短期の旅行をする人に当てはまるものだけ`}を載せています。利用者の入力ではありません。`,
    '遠征条件の開催地がこの国でない場合は、この情報を使わないでください。',
    '',
    '## 渡航情報の扱い',
    '- 画面には、この情報が状態・確認日・出典つきで別に表示される。本文には内容を書き写さず、それに合わせた準備（何を、いつまでに）を書く',
    '- 【確認済み】の項目は検索し直さない。これと違うことを本文に書かない',
    '- 【要再確認】【未確認】の項目は検索で確かめる。確かめられなければ「公式で要確認」と書く。「不要」とは書かない',
    '- 対象が限られる項目（経由地、乗り継ぎ、日数など）は、その条件を必ず添える',
    '- 税関（国に持ち込めるか）、空港の保安検査（機内に持ち込めるか）、航空会社の条件は別の決まり。混ぜて書かない。ここに無い国や航空会社の決まりを、ほかの国の決まりから推定しない',
    '- 載っていない品目は「確認できていない」とし、「持ち込める」とは書かない',
    ...(ownCountry ? ['', '- 自分の国の旅券で入る国なので、入国条件は無い'] : block('入国', entry)),
    ...block('税関・検疫（国に持ち込むとき）', customs),
    ...security.flatMap(({ leg, from, items }) => block(`空港の保安検査：${leg === 'outbound' ? '行き' : '帰り'}（${from}の空港）`, items)),
    ...transit.flatMap(({ via, items }) => block(`${via}で乗り継ぐ場合だけ`, items)),
    ...(advisory ? ['', `## 危険情報（${advisory.issuer}）`, advisoryLine(advisory)] : []),
  ].join('\n');
}
