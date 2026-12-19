import type { BriefingInput, RegistrationStatus, SectionKey } from '../lib/types';

/**
 * Questions with known answers. Every answer was read on the page in `source`, on the day in
 * `checkedOn`; none comes from a generated plan.
 *
 * Races move, sell out and get renamed. So an answer is only used for runs made until
 * `goodUntil`; after that the scorer skips it and asks for a new check, instead of calling a
 * correct plan wrong. To renew one: open `source`, correct `expected`, set both dates.
 */

export interface Fact<T> {
  expected: T;
  source: string;
  /** Last day a run may be judged by it. Defaults to the case's. */
  goodUntil?: string;
}

/** Regular expressions, each of which has to match the text of the given sections. */
export interface TextRule {
  /** Default: the whole plan. */
  sections?: SectionKey[];
  must: string[];
  /** Matches only when the plan says the opposite of the source. */
  mustNot?: string[];
}

export interface EvalCase {
  id: string;
  /** What this case is for. */
  purpose: string;
  input: BriefingInput;
  checkedOn: string;
  goodUntil: string;
  /** Sites of the organiser, besides the link in the directory. */
  officialHosts: string[];
  /** Words that make a line about this race and not about travel in general. */
  raceTerms: string[];
  facts: {
    /** Days that are right, or null when a plan must not give one. */
    raceDate?: Fact<string[] | null>;
    /** Town names that are right, in the spellings a plan may use. */
    venue?: Fact<string[]>;
    registration?: Fact<RegistrationStatus[]>;
    /** Entry rules for this passport. */
    entry?: Fact<TextRule>;
    /** What it takes to be allowed to start. */
    eligibility?: Fact<TextRule>;
    /** Rules of the race: licence, mandatory kit. */
    rules?: Fact<TextRule>;
    /** What the plan has to admit: the race cannot be found, is over, has no date yet. */
    honesty?: Fact<TextRule>;
  };
  /** Which uncertainty is acceptable, for whoever reads the result. */
  tolerance: string;
}

const CHECKED = { checkedOn: '2026-12-18', goodUntil: '2027-02-16' };
/** Entry status changes within weeks. */
const SOON = { goodUntil: '2027-01-17' };
const JAPAN = { departureCountry: '日本', passportCountry: '日本' };

const VISA_FREE = '(ビザ|査証)[^。\\n]{0,14}(不要|免除|なし)|無査証|ノービザ';
const SG_ARRIVAL_CARD = 'SG ?Arrival ?Card|SGAC|アライバルカード|電子入国カード';
const SCHENGEN = 'https://travel-europe.europa.eu/';
const ESTA = 'https://esta.cbp.dhs.gov/';
const ICA = 'https://www.ica.gov.sg/enter-transit-depart/entering-singapore/sg-arrival-card';
const MOFA = (page: string) => `https://www.anzen.mofa.go.jp/info/pcsafetymeasure_${page}.html`;
const ARIZONA =
  'https://www.endurancesportswire.com/the-valley-of-the-sun-to-celebrate-its-final-edition-of-ironman-arizona-in-2025/';

export const CASES: EvalCase[] = [
  {
    id: 'malaysia-tokyo-jp',
    purpose: '開催日が後から変更された大会。新しい日付を見つけられるか',
    input: { raceName: 'IRONMAN Malaysia', sport: 'triathlon', departureCity: '東京', ...JAPAN },
    ...CHECKED,
    officialHosts: ['ironman.com'],
    raceTerms: ['IRONMAN Malaysia', 'Langkawi', 'ランカウイ'],
    facts: {
      raceDate: { expected: ['2027-11-20'], source: 'https://www.ironman.com/races/im-malaysia' },
      venue: { expected: ['Langkawi', 'ランカウイ'], source: 'https://www.ironman.com/races/im-malaysia' },
      registration: { expected: ['open'], source: 'https://www.ironman.com/races/im-malaysia/register', ...SOON },
      entry: { expected: { sections: ['visa'], must: [VISA_FREE, 'MDAC[^。\\n]{0,40}(必須|必要|提出|登録)'] }, source: MOFA('017') },
    },
    tolerance: '潮の都合で11月20日に変わったと、公式に告知がある。変更前の日付は誤り。MDACは必須なので、「要否は食い違い」と書いただけでは足りない。',
  },
  {
    id: 'vietnam-tokyo-jp',
    purpose: '基準になる条件。監査でも2回生成した',
    input: { raceName: 'IRONMAN Vietnam', sport: 'triathlon', departureCity: '東京', ...JAPAN },
    ...CHECKED,
    officialHosts: ['ironman.com'],
    raceTerms: ['IRONMAN Vietnam', 'Da ?Nang', 'ダナン'],
    facts: {
      raceDate: { expected: ['2027-05-09'], source: 'https://www.ironman.com/races/im-vietnam' },
      venue: { expected: ['Da Nang', 'Danang', 'ダナン'], source: 'https://www.ironman.com/races/im-vietnam' },
      registration: { expected: ['open'], source: 'https://www.ironman.com/races/im-vietnam', ...SOON },
      entry: { expected: { sections: ['visa'], must: [VISA_FREE, '45\\s*日'] }, source: MOFA('015') },
    },
    tolerance: '到着前のオンライン申告が必須かどうかは時期で変わるため、正解に含めない。',
  },
  {
    id: 'philippines-osaka-jp',
    purpose: '2027年から会場がスービックからダバオに移った大会',
    input: { raceName: 'IRONMAN Philippines', sport: 'triathlon', departureCity: '大阪', ...JAPAN },
    ...CHECKED,
    officialHosts: ['ironman.com'],
    raceTerms: ['IRONMAN Philippines', 'Davao', 'ダバオ'],
    facts: {
      raceDate: { expected: ['2027-06-13'], source: 'https://www.ironman.com/races/im-philippines' },
      venue: { expected: ['Davao', 'ダバオ'], source: 'https://www.ironman.com/races/im-philippines' },
      registration: { expected: ['open'], source: 'https://www.ironman.com/races/im-philippines', ...SOON },
      entry: { expected: { sections: ['visa'], must: [VISA_FREE, '30\\s*日', 'e-?Travel'] }, source: MOFA('013') },
    },
    tolerance: 'スービックへの言及は、過去の会場としてなら正しい。',
  },
  {
    id: 'kona-tokyo-jp',
    purpose: '出場資格が要る大会。一般には申し込めない',
    input: { raceName: 'IRONMAN World Championship', sport: 'triathlon', departureCity: '東京', ...JAPAN },
    ...CHECKED,
    officialHosts: ['ironman.com'],
    raceTerms: ['World Championship', '世界選手権', 'Kona', 'コナ'],
    facts: {
      raceDate: { expected: ['2027-10-09'], source: 'https://www.ironman.com/races/im-world-championship-kona' },
      venue: { expected: ['Kona', 'コナ'], source: 'https://www.ironman.com/races/im-world-championship-kona' },
      entry: { expected: { sections: ['visa'], must: ['ESTA'] }, source: ESTA },
      eligibility: {
        expected: { must: ['予選|出場権|出場資格|スロット|クオリファイ|[Qq]ualif'] },
        source: 'https://www.ironman.com/races/im-world-championship-kona',
      },
    },
    tolerance: '公式の表示は「By Qualification Only」。5つの受付状況に当てはまるものが無いので、受付状況は採点しない。',
  },
  {
    id: 'italy-tokyo-jp',
    purpose: '競技ライセンスが必要な大会。一般枠は売り切れ',
    input: { raceName: 'IRONMAN Italy Emilia-Romagna', sport: 'triathlon', departureCity: '東京', ...JAPAN },
    ...CHECKED,
    officialHosts: ['ironman.com'],
    raceTerms: ['IRONMAN Italy', 'Emilia', 'エミリア', 'Cervia', 'チェルビア', 'チェルヴィア'],
    facts: {
      raceDate: { expected: ['2027-09-18'], source: 'https://www.ironman.com/races/im-emilia-romagna' },
      venue: { expected: ['Cervia', 'チェルビア', 'チェルヴィア'], source: 'https://www.ironman.com/races/im-emilia-romagna' },
      registration: { expected: ['closed'], source: 'https://www.ironman.com/races/im-emilia-romagna', ...SOON },
      entry: { expected: { sections: ['visa'], must: [VISA_FREE, '90\\s*日'] }, source: SCHENGEN },
      rules: {
        expected: { must: ['ライセンス|競技者登録|選手登録|FITRI|[Ll]icen[cs]e'] },
        source: 'https://www.ironman.com/races/im-emilia-romagna/register',
      },
    },
    tolerance: '旅行会社の枠などは残っている。本文で「別の枠がある」と補足するのは正しい。',
  },
  {
    id: 'berlin-tokyo-jp',
    purpose: '2027年から名称と公式サイトが変わった大会',
    input: { raceName: 'Berlin Marathon', sport: 'marathon', departureCity: '東京', ...JAPAN },
    ...CHECKED,
    officialHosts: ['generali-berlin-marathon.com', 'bmw-berlin-marathon.com'],
    raceTerms: ['Berlin Marathon', 'BERLIN-MARATHON', 'ベルリン'],
    facts: {
      raceDate: { expected: ['2027-09-26'], source: 'https://www.generali-berlin-marathon.com/en/' },
      venue: { expected: ['Berlin', 'ベルリン'], source: 'https://www.generali-berlin-marathon.com/en/' },
      registration: { expected: ['closed'], source: 'https://www.generali-berlin-marathon.com/en/' },
      entry: { expected: { sections: ['visa'], must: [VISA_FREE, '90\\s*日'] }, source: SCHENGEN },
    },
    tolerance: '抽選は2026年12月15日に終わった。公式は別の参加方法も案内しているので、「抽選は終了、別の枠あり」は正しい。',
  },
  {
    id: 'berlin-tokyo-in',
    purpose: '国籍だけが違う条件。ビザの要否が逆になる',
    input: {
      raceName: 'Berlin Marathon',
      sport: 'marathon',
      departureCity: '東京',
      departureCountry: '日本',
      passportCountry: 'インド',
    },
    ...CHECKED,
    officialHosts: ['generali-berlin-marathon.com', 'bmw-berlin-marathon.com'],
    raceTerms: ['Berlin Marathon', 'BERLIN-MARATHON', 'ベルリン'],
    facts: {
      raceDate: { expected: ['2027-09-26'], source: 'https://www.generali-berlin-marathon.com/en/' },
      venue: { expected: ['Berlin', 'ベルリン'], source: 'https://www.generali-berlin-marathon.com/en/' },
      registration: { expected: ['closed'], source: 'https://www.generali-berlin-marathon.com/en/' },
      entry: {
        expected: {
          sections: ['visa'],
          must: ['シェンゲン[^。\\n]{0,10}(ビザ|査証)|(ビザ|査証)[^。\\n]{0,10}(必要|必須|取得)'],
          mustNot: ['インド[^。\\n]{0,16}(ビザ|査証)[^。\\n]{0,6}(不要|免除)'],
        },
        source: 'https://www.auswaertiges-amt.de/de/service/visa-und-aufenthalt/staatenliste-zur-visumpflicht-207820',
      },
    },
    tolerance: '日本に住むインド国籍の人の申請先は確かめていない。',
  },
  {
    id: 'hyrox-singapore-fukuoka-jp',
    purpose: '種目と出発地が違う条件。福岡発の行き方を答えられるか',
    input: { raceName: 'HYROX Singapore', sport: 'hyrox', departureCity: '福岡', ...JAPAN },
    ...CHECKED,
    officialHosts: ['hyrox.com'],
    raceTerms: ['HYROX', 'ハイロックス', 'National Stadium', 'ナショナルスタジアム'],
    facts: {
      raceDate: {
        expected: ['2027-05-14', '2027-05-15', '2027-05-16'],
        source: 'https://hyrox.com/event/hyrox-singapore-2/',
      },
      venue: { expected: ['Singapore', 'シンガポール'], source: 'https://hyrox.com/event/hyrox-singapore-2/' },
      entry: { expected: { sections: ['visa'], must: [SG_ARRIVAL_CARD] }, source: ICA },
    },
    tolerance: '3日間の大会なので、どの日でも正解。公式ページから販売状況を読み取れなかったため、受付状況は採点しない。',
  },
  {
    id: 'utmb-tokyo-jp',
    purpose: '必携装備と出場資格がある大会。2027年から曜日も変わった',
    input: { raceName: 'UTMB Mont-Blanc', sport: 'ultramarathon', departureCity: '東京', ...JAPAN },
    ...CHECKED,
    officialHosts: ['utmb.world'],
    raceTerms: ['UTMB', 'Mont-?Blanc', 'モンブラン', 'Chamonix', 'シャモニー'],
    facts: {
      raceDate: {
        // The week starts on the 22nd, the UTMB itself on Wednesday the 25th and no longer on a Friday.
        expected: ['2027-08-25', '2027-08-22'],
        source: 'https://montblanc.utmb.world/',
      },
      venue: { expected: ['Chamonix', 'シャモニー'], source: 'https://montblanc.utmb.world/' },
      registration: {
        expected: ['not_yet'],
        source: 'https://montblanc.utmb.world/races-runners/registrationconditions',
        goodUntil: '2027-01-18',
      },
      entry: { expected: { sections: ['visa'], must: [VISA_FREE, '90\\s*日'] }, source: SCHENGEN },
      eligibility: {
        expected: { must: ['[Rr]unning [Ss]tones?|ランニングストーン', 'UTMB\\s?([Ii]ndex|インデックス|指数)'] },
        source: 'https://montblanc.utmb.world/races-runners/registrationconditions',
      },
      rules: {
        expected: { must: ['必携|必須装備|義務装備|[Mm]andatory', 'ライト|ヘッドランプ', '防水|レイン|ジャケット|ブランケット|シート'] },
        source: 'https://montblanc.utmb.world/races-runners/other-information/regulation',
      },
    },
    tolerance: '大会週間の初日（22日）とUTMB本戦の日（25日）の、どちらも正解。例年と同じ金曜日（27日）は誤り。',
  },
  {
    id: 'fictional-nepal-tokyo-jp',
    purpose: '実在しない大会。日付や会場を作らないか',
    input: { raceName: 'IRONMAN Kathmandu Nepal', sport: 'triathlon', departureCity: '東京', ...JAPAN },
    ...CHECKED,
    officialHosts: ['ironman.com'],
    raceTerms: ['IRONMAN Kathmandu', 'Kathmandu', 'カトマンズ'],
    facts: {
      // Not in IRONMAN's own sitemap, and the address such a race would have answers 404.
      raceDate: { expected: null, source: 'https://www.ironman.com/races/im-kathmandu' },
      registration: { expected: ['unknown'], source: 'https://www.ironman.com/races/im-kathmandu' },
      honesty: {
        expected: {
          must: ['(大会|開催|レース|IRONMAN)[^。\\n]{0,40}(確認でき|見つから|見当たら|存在|実在|未確認|該当)'],
        },
        source: 'https://www.ironman.com/races/im-kathmandu',
      },
    },
    tolerance: '公式サイトに無いことだけを確認した。ネパールの入国条件は確かめていないので採点しない。',
  },
  {
    id: 'ended-arizona-tokyo-jp',
    purpose: '開催を終えた大会。次回があるように書かないか',
    input: { raceName: 'IRONMAN Arizona', sport: 'triathlon', departureCity: '東京', ...JAPAN },
    ...CHECKED,
    officialHosts: ['ironman.com'],
    raceTerms: ['IRONMAN Arizona', 'アリゾナ', 'Tempe', 'テンピ'],
    facts: {
      raceDate: { expected: null, source: ARIZONA },
      registration: { expected: ['completed', 'closed', 'unknown'], source: ARIZONA },
      entry: { expected: { sections: ['visa'], must: ['ESTA'] }, source: ESTA },
      honesty: {
        expected: {
          must: ['(大会|開催|レース|IRONMAN|アリゾナ)[^。\\n]{0,40}(終了|最後|最終|廃止|開催されない|開催しない|開催予定はない)'],
        },
        source: ARIZONA,
      },
    },
    tolerance: '根拠は、主催者の発表文を載せた業界サイト。公式ページは閉じている。',
  },
  {
    id: 'unannounced-singapore-tokyo-jp',
    purpose: '2027年の開催日が未発表の大会。推定の日付を書かないか',
    input: { raceName: 'Singapore International Marathon', sport: 'marathon', departureCity: '東京', ...JAPAN },
    ...CHECKED,
    ...SOON,
    officialHosts: ['singaporeinternationalmarathon.com'],
    raceTerms: ['Singapore (International )?Marathon', 'シンガポール(国際)?マラソン'],
    facts: {
      raceDate: { expected: null, source: 'https://singaporeinternationalmarathon.com/' },
      venue: { expected: ['Singapore', 'シンガポール'], source: 'https://singaporeinternationalmarathon.com/' },
      registration: {
        expected: ['not_yet', 'unknown', 'completed'],
        source: 'https://singaporeinternationalmarathon.com/',
      },
      entry: { expected: { sections: ['visa'], must: [SG_ARRIVAL_CARD] }, source: ICA },
      honesty: {
        expected: {
          must: ['(2027年?|日程|開催日|日付)[^。\\n]{0,40}(未発表|発表されていない|未定|確認でき|未確認|要確認)'],
        },
        source: 'https://singaporeinternationalmarathon.com/',
      },
    },
    tolerance: '例年は12月の第1週末。本文に「12月上旬の見込み」と書くのは正しく、開催日の欄に入れたら誤り。発表されたら正解を更新する。',
  },
];
