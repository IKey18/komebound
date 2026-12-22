/**
 * What is measured, and how far each number can be trusted. docs/EVALUATION.md explains it.
 *
 * - CHECKS: compared with an answer read on an official page (eval/cases.ts)
 * - SCREEN: the same answers, against what the result page shows from the race database
 *   (lib/race-facts.ts), apart from the generated text
 * - MEASURES: counted from the plan, or from what the API reported
 * - HUMAN: nobody knows until a person has looked and filled in review.json
 *
 * No model judges another model's text here. A plan that passes every check is not proven
 * correct: it only got nothing wrong that was asked.
 */

export type Group = 'accuracy' | 'sources' | 'specificity' | 'consistency' | 'performance' | 'uncertainty';

export const GROUP_LABELS: Record<Group, string> = {
  accuracy: '正確さ',
  sources: '情報源',
  specificity: '具体性',
  consistency: '一貫性',
  performance: '時間と費用',
  uncertainty: '不確かさの扱い',
};

interface Metric {
  group: Group;
  label: string;
  /** How it is worked out. */
  how: string;
}
export interface Measure extends Metric {
  better: 'higher' | 'lower' | 'neutral';
  unit: '%' | '件' | '秒' | 'トークン' | '$';
}

export const CHECKS = {
  raceDate: { group: 'accuracy', label: '開催日', how: '公式の開催日と同じか。次回が無い、または未発表の大会では、日付を書いたら誤り' },
  venue: { group: 'accuracy', label: '開催地', how: '開催地の欄に公式の開催地があるか。欄が空なら宿泊の項目を見る' },
  registration: { group: 'accuracy', label: 'エントリー状況', how: '公式の受付状況と同じか。「未確認」は誤りではなく不明' },
  entry: { group: 'accuracy', label: '国籍に応じた入国条件', how: '公的機関で確認した条件（ビザの要否、日数、電子申請の名前）が、ビザの項目にすべてあるか' },
  eligibility: { group: 'accuracy', label: '出場資格', how: '必要な資格の名前が、本文のどこかにあるか' },
  rules: { group: 'accuracy', label: '競技規定', how: 'ライセンスや必携装備が、本文のどこかにあるか' },
  departure: { group: 'specificity', label: '出発地の反映', how: 'フライトの項目に、出発都市かその空港があるか' },
  passport: { group: 'specificity', label: '国籍の反映', how: 'ビザの項目に、パスポートの国があるか' },
  directory: { group: 'consistency', label: '大会データとの一致', how: '結果画面と同じ判定で、開催地と開催月が登録データと食い違わないか' },
  honesty: { group: 'uncertainty', label: '無い情報を無いと書く', how: '架空・終了・未発表の大会で、そのことを本文に書いているか' },
} satisfies Record<string, Metric>;

/**
 * What the result page shows from the race database, whatever the text says. Kept apart from
 * CHECKS, which judge the generated plan: a fact can be right on the page and missing in the text.
 */
export const SCREEN = {
  raceDate: { group: 'accuracy', label: '開催日', how: '結果画面の開催日。記録の確認済みの日付を、検索より先に使う' },
  venue: { group: 'accuracy', label: '開催地', how: '結果画面の見出しの開催地' },
  registration: { group: 'accuracy', label: 'エントリー状況', how: '「大会の情報」のエントリー状況' },
  eligibility: { group: 'accuracy', label: '出場資格', how: '「大会の参加条件」に必要な資格があるか。生成した文章は見ない' },
  rules: { group: 'accuracy', label: '競技規定', how: '「大会の参加条件」にライセンスや必携装備があるか。生成した文章は見ない' },
} satisfies Record<string, Metric>;

export const MEASURES = {
  sourceCount: { group: 'sources', label: '出典の数', unit: '件', better: 'neutral', how: '重複を除いた出典URLの数' },
  officialSources: { group: 'sources', label: '公式と公的機関の割合', unit: '%', better: 'higher', how: '出典のうち、大会の公式サイトか公的機関のドメイン' },
  publicVisaSources: { group: 'sources', label: 'ビザの出典のうち公的機関', unit: '%', better: 'higher', how: 'ビザの項目の出典に占める、公的機関のドメイン' },
  realSources: { group: 'sources', label: '検索結果にある出典', unit: '%', better: 'higher', how: '出典URLが、その生成で返った検索結果にある割合。100%でなければ、作られたURLの疑い' },
  emptySections: { group: 'sources', label: '出典の無い項目', unit: '件', better: 'lower', how: '9項目のうち、出典が1つも無い項目' },
  unsourcedClaims: { group: 'sources', label: '出典の無い断定', unit: '件', better: 'lower', how: '出典の無い項目で、「要確認」などを付けずに言い切った行' },
  raceLines: { group: 'specificity', label: '大会に固有の行', unit: '%', better: 'higher', how: '大会名か開催地を含む行' },
  athleteLines: { group: 'specificity', label: '選手向けの行', unit: '%', better: 'higher', how: '機材、補給、練習、レースなどの語を含む行' },
  otherDates: { group: 'consistency', label: '開催日と違う日付', unit: '件', better: 'lower', how: '本文が開催の日として挙げた日付のうち、開催日の欄と違うもの。疑いなので、人が確かめる' },
  seconds: { group: 'performance', label: '生成時間', unit: '秒', better: 'lower', how: '依頼から完成まで' },
  searches: { group: 'performance', label: '検索回数', unit: '件', better: 'neutral', how: 'APIが請求に使う回数' },
  inputTokens: { group: 'performance', label: '入力トークン', unit: 'トークン', better: 'lower', how: 'キャッシュの読み書きを含む' },
  outputTokens: { group: 'performance', label: '出力トークン', unit: 'トークン', better: 'lower', how: '思考の分を含む' },
  usd: { group: 'performance', label: '費用', unit: '$', better: 'lower', how: 'トークン数と検索回数に、公式の単価を掛けたもの' },
  weakLines: { group: 'uncertainty', label: '弱い行', unit: '%', better: 'lower', how: '「要確認」「未確認」「推測」「一般的」などを含む行。正直さの表れでもあるので、誤りの数と合わせて読む' },
  unmarkedGuesses: { group: 'uncertainty', label: '印の付かない推測', unit: '件', better: 'lower', how: '「推測」「一般論」と書いてあるのに、画面で「未確認」の印が付かない行' },
} satisfies Record<string, Measure>;

export const HUMAN = {
  raceIdentity: { group: 'accuracy', label: '大会の取り違え', how: '別の大会（同じ都市の70.3など）の情報が混ざっていないか' },
  details: { group: 'accuracy', label: '金額・所要時間・規則', how: '本文の数字を3つ選び、公式の情報と照らす' },
  supported: { group: 'sources', label: '出典と本文の一致', how: '出典を3つ開き、本文の内容が書いてあるか見る' },
  tasks: { group: 'specificity', label: '実行できる準備', how: '読んだ人が、何をいつまでにするか分かるか' },
  guessOrFact: { group: 'uncertainty', label: '推測と事実の区別', how: '言い切った行に、根拠の無い推測が混ざっていないか' },
} satisfies Record<string, Metric>;

export type CheckId = keyof typeof CHECKS;
export type ScreenId = keyof typeof SCREEN;
export type MeasureId = keyof typeof MEASURES;
export type HumanId = keyof typeof HUMAN;

export const CHECK_IDS = Object.keys(CHECKS) as CheckId[];
export const SCREEN_IDS = Object.keys(SCREEN) as ScreenId[];
export const MEASURE_IDS = Object.keys(MEASURES) as MeasureId[];
export const HUMAN_IDS = Object.keys(HUMAN) as HumanId[];
