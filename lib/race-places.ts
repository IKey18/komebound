import { countryInfo } from './countries';
import { Race } from './races';

/** Host town in Japanese, for display and search. `race.city` keeps the local spelling. */
export const PLACE_JA: Record<string, string> = {
  'ironman-world-championship-kona': 'ハワイ島コナ',
  'ironman-world-championship-nice': 'ニース',
  'ironman-texas': 'テキサス州ザ・ウッドランズ',
  'ironman-lake-placid': 'ニューヨーク州レイクプラシッド',
  'ironman-wisconsin': 'ウィスコンシン州マディソン',
  'ironman-maryland': 'メリーランド州ケンブリッジ',
  'ironman-florida': 'フロリダ州パナマシティビーチ',
  'ironman-arizona': 'アリゾナ州テンピ',
  'ironman-chattanooga': 'テネシー州チャタヌーガ',
  'ironman-california': 'カリフォルニア州サクラメント',
  'ironman-cozumel': 'コスメル',
  'ironman-frankfurt': 'フランクフルト',
  'ironman-hamburg': 'ハンブルク',
  'ironman-copenhagen': 'コペンハーゲン',
  'ironman-tallinn': 'タリン',
  'ironman-kalmar': 'カルマル',
  'ironman-emilia-romagna': 'チェルビア',
  'ironman-wales': 'ウェールズ・テンビー',
  'ironman-switzerland': 'トゥーン',
  'ironman-vitoria': 'ビトリア',
  'ironman-lanzarote': 'ランサローテ島',
  'ironman-france': 'ニース',
  'ironman-austria': 'クラーゲンフルト',
  'ironman-barcelona': 'バルセロナ近郊カレリャ',
  'ironman-cascais': 'カスカイス',
  'ironman-vichy': 'ヴィシー',
  'ironman-les-sables-dolonne': 'レ・サーブル・ドロンヌ',
  'ironman-cairns': 'ケアンズ',
  'ironman-australia': 'ポートマッコーリー',
  'ironman-western-australia': 'バッセルトン',
  'ironman-new-zealand': 'タウポ',
  'ironman-south-hokkaido': '北海道',
  'ironman-malaysia': 'ランカウイ',
  'ironman-vietnam': 'ダナン',
  'ironman-philippines': 'スービック',
  'ironman-brazil': 'フロリアノポリス',
  'ironman-south-africa': 'ポートエリザベス',
  'berlin-marathon': 'ベルリン',
  'london-marathon': 'ロンドン',
  'boston-marathon': 'ボストン',
  'nyc-marathon': 'ニューヨーク',
  'chicago-marathon': 'シカゴ',
  'honolulu-marathon': 'ハワイ州ホノルル',
  'utmb-mont-blanc': 'シャモニー',
  'hyrox-singapore': 'シンガポール',
  'sydney-marathon': 'シドニー',
  'gold-coast-marathon': 'ゴールドコースト',
  'valencia-marathon': 'バレンシア',
  'amsterdam-marathon': 'アムステルダム',
  'seoul-marathon': 'ソウル',
  'taipei-marathon': '台北',
  'singapore-marathon': 'シンガポール',
  'hong-kong-marathon': '香港',
  'comrades-marathon': 'ダーバン〜ピーターマリッツバーグ',
  'western-states-100': 'カリフォルニア州オリンピックバレー〜オーバーン',
  'lavaredo-ultra-trail': 'コルティナ・ダンペッツォ',
};

export function countryLabel(race: Race): string {
  return countryInfo(race.country)?.nameJa ?? race.country;
}

/** 「ドイツ・ベルリン」, or just 「香港」 where the two are the same. */
export function placeLabel(race: Race): string {
  const country = countryLabel(race);
  const place = PLACE_JA[race.slug] ?? race.city;
  return place === country ? country : `${country}・${place}`;
}
