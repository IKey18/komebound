import type { Discipline } from './race-data/schema';
import type { Sport } from './types';

/**
 * What an athlete prepares for a race abroad, by the kind of race: general advice, true of the
 * sport and not of one race. What a race itself asks for comes from its record
 * (lib/checklist.ts, raceItems), and the two are never mixed: nothing here may say that
 * something is required. docs/ATHLETE_KNOWLEDGE_SPEC.md has the rules for adding to it.
 */

export type PrepKind = 'triathlon' | 'road' | 'road-ultra' | 'trail' | 'hyrox' | 'other';

/**
 * A sport the form offers can be two kinds of race: an ultramarathon on roads needs no poles.
 * The directory knows which; for a race it does not have, an ultramarathon is taken for a trail.
 */
export function prepKind(sport: Sport, discipline?: Discipline): PrepKind {
  if (sport === 'triathlon' || sport === 'hyrox') return sport;
  if (sport === 'marathon') return 'road';
  if (sport === 'ultramarathon') return discipline === 'road-running' ? 'road-ultra' : 'trail';
  return discipline === 'trail-running' ? 'trail' : discipline === 'road-running' ? 'road' : 'other';
}

export interface PrepItem {
  /** Ticks are stored under it. A new meaning needs a new id. */
  id: string;
  label: string;
  /** One line on how or why, only where the label leaves a question. */
  detail?: string;
  /** task: before leaving. pack: to bring. onsite: between arrival and the way home. */
  category: 'task' | 'pack' | 'onsite';
  /** Default: every kind. */
  for?: PrepKind[];
  /** Left out when the race's own confirmed list of this topic is shown instead. */
  replacedBy?: 'kit' | 'documents';
}

const RUNS: PrepKind[] = ['road', 'road-ultra', 'trail'];
const TRI: PrepKind[] = ['triathlon'];
const ROAD: PrepKind[] = ['road', 'road-ultra'];
const TRAIL: PrepKind[] = ['trail'];
const LONG: PrepKind[] = ['trail', 'road-ultra'];
const HYROX: PrepKind[] = ['hyrox'];

export const PREP_ITEMS: PrepItem[] = [
  /* ---------- 出発までに ---------- */
  { id: 'entry', label: '大会エントリーと登録内容の確認', detail: '氏名はパスポートと同じ表記にする', category: 'task' },
  { id: 'passport_expiry', label: 'パスポートの残存期間を確認', category: 'task' },
  { id: 'visa', label: '入国手続き（ビザ・電子渡航認証など）の要否を確認', category: 'task' },
  { id: 'flight', label: 'フライト予約', category: 'task' },
  { id: 'hotel', label: '宿の予約', detail: 'スタート・受付・フィニッシュが別の場所のこともある。位置関係を見て選ぶ', category: 'task' },
  { id: 'insurance', label: '海外旅行保険', detail: '競技中の事故と救急搬送が補償されるかを確かめる', category: 'task' },
  { id: 'transfer', label: '空港から宿、宿から会場への移動手段を確認', detail: '早朝のスタートでは、公共交通が動いていないことがある', category: 'task' },
  { id: 'forex', label: '現金とカードの準備', category: 'task' },
  { id: 'esim', label: '通信手段（eSIM・SIM・ローミング）の準備', category: 'task' },
  { id: 'guide', label: '大会の選手向け案内を読む', category: 'task' },
  { id: 'bike_ship', label: 'バイクを運ぶか現地で借りるかを決めて手配', detail: '運ぶなら航空会社の大きさ・重さ・料金・事前申請、借りるならサイズ・ペダル・受け取り場所を確かめる', category: 'task', for: TRI },
  { id: 'bike_fit', label: 'サドルの高さとハンドルの位置を測って記録', detail: '組み立て直したあとや借りたバイクで、同じ位置に戻すため', category: 'task', for: TRI },
  { id: 'bike_service', label: 'バイクの整備と、分解・組み立ての練習', category: 'task', for: TRI },
  // A new id: a tick on the old item meant "packed in checked baggage", which is not what this asks.
  { id: 'co2_rules', label: 'CO2カートリッジの可否を全便で確認（できなければ現地で購入）', category: 'task', for: TRI },
  { id: 'fuel_plan', label: '補給の計画を立てる', detail: 'エイドで配られるものを確かめ、合わないものは自分で持つ。練習で一度試す', category: 'task', for: ['triathlon', ...RUNS] },
  { id: 'night_practice', label: '装備を背負った練習と、夜間走行の練習', category: 'task', for: TRAIL },
  { id: 'pole_check', label: 'ポールの運び方を航空会社に確認', detail: '使う場合。機内に持ち込めない会社が多い', category: 'task', for: TRAIL },
  { id: 'division', label: 'カテゴリーと使用重量を確認', detail: 'Open・Pro・Doubles・Relay。ダブルスとリレーは、相手と分担も決めておく', category: 'task', for: HYROX },

  /* ---------- 持ち物 ---------- */
  { id: 'passport', label: 'パスポート', category: 'pack' },
  { id: 'entry_docs', label: '申込の確認メールと、受付で見せる身分証', category: 'pack', replacedBy: 'documents' },
  { id: 'race_wear', label: 'レースウェア', detail: '機内に持ち込む荷物へ。預けた荷物が遅れても走れるように', category: 'pack' },
  { id: 'gps_watch', label: 'GPSウォッチ・充電器', category: 'pack' },
  { id: 'nutrition', label: '補給食', detail: '食品の持ち込みの決まりは国ごとに違う', category: 'pack' },
  { id: 'sunscreen', label: '日焼け止め', category: 'pack', for: ['triathlon', ...RUNS, 'other'] },
  { id: 'first_aid', label: '常備薬・救急用品', category: 'pack' },

  { id: 'goggles', label: 'ゴーグル（予備も）', category: 'pack', for: TRI },
  { id: 'wetsuit', label: 'ウェットスーツ', detail: '着られるかどうかは、当日の水温と大会の規定で決まる', category: 'pack', for: TRI },
  { id: 'helmet', label: 'ヘルメット', category: 'pack', for: TRI },
  { id: 'bike_shoes', label: 'バイクシューズ・クリート・ペダル', detail: '借りる場合も、ペダルは自分のものを持っていく', category: 'pack', for: TRI },
  { id: 'tube_tool', label: 'チューブ・タイヤレバー・携帯ポンプ・工具', category: 'pack', for: TRI },
  { id: 'bottles', label: 'ボトルと補給食の入れ物', category: 'pack', for: TRI },
  { id: 'run_shoes_tri', label: 'ランシューズ', category: 'pack', for: TRI },
  { id: 'race_belt', label: 'レースベルト', category: 'pack', for: TRI },

  { id: 'race_shoes', label: 'レースシューズ（履き慣らしたもの）', category: 'pack', for: ROAD },
  { id: 'race_belt_m', label: '安全ピンかレースベルト', category: 'pack', for: ROAD },
  { id: 'start_layer', label: 'スタート待ちの防寒着', detail: '整列は早い。寒い時期は、手放せる上着かポンチョがあると助かる', category: 'pack', for: ROAD },

  { id: 'mandatory', label: '必携装備', detail: '大会の一覧で、自分の種目の欄を確かめて用意する', category: 'pack', for: TRAIL, replacedBy: 'kit' },
  { id: 'trail_shoes', label: 'トレイルシューズ', detail: '路面とぬかるみに合うものを。長い種目は替えの1足も', category: 'pack', for: TRAIL },
  { id: 'vest', label: 'ランニングベスト・ソフトフラスク', category: 'pack', for: TRAIL },
  { id: 'headlamp', label: 'ヘッドライトと予備電池', category: 'pack', for: LONG, replacedBy: 'kit' },
  { id: 'rain_jacket', label: '防水ジャケット・防寒着', category: 'pack', for: TRAIL, replacedBy: 'kit' },
  { id: 'cup', label: 'マイカップ・食器', detail: '使い捨てのカップを置かない大会がある', category: 'pack', for: TRAIL, replacedBy: 'kit' },
  { id: 'poles', label: 'トレッキングポール（使う場合）', category: 'pack', for: TRAIL },

  { id: 'hybrid_shoes', label: '床で滑りにくいシューズ', detail: 'ランとスレッドの両方で使えるもの', category: 'pack', for: HYROX },
  { id: 'knee_sleeve', label: 'ニースリーブ・グローブ（使う場合）', category: 'pack', for: HYROX },

  /* ---------- 現地に着いてから ---------- */
  { id: 'checkin', label: '受付を済ませ、ゼッケンを受け取る', detail: '当日の受付が無い大会が多い。締切の時刻を先に見ておく', category: 'onsite' },
  { id: 'start_route', label: '会場までの移動手段と所要時間を確かめる', category: 'onsite' },
  { id: 'bike_test', label: 'バイクを組み立て、変速とブレーキを確かめて試走', category: 'onsite', for: TRI },
  { id: 'swim_test', label: '試泳の時間があれば泳ぎ、水温と目印を確かめる', category: 'onsite', for: TRI },
  { id: 'gear_bags', label: 'T1・T2の荷物をバッグに分ける', detail: '途中で受け取る荷物（スペシャルニーズ）があるかも案内で確かめる', category: 'onsite', for: TRI },
  { id: 'bike_checkin', label: 'バイクとバッグを預け、自分のラックの位置を覚える', category: 'onsite', for: TRI },
  { id: 'gear_pickup', label: 'レース後のバイクとバッグの引き取り時間を確かめる', category: 'onsite', for: TRI },
  { id: 'start_block', label: 'スタートブロックと整列の締切を確かめる', category: 'onsite', for: ['road'] },
  { id: 'baggage', label: '荷物預けの場所・締切・使える袋を確かめる', category: 'onsite', for: ROAD },
  { id: 'aid_gap', label: 'エイドの間隔と関門の時刻から、持つ水と補給の量を決める', category: 'onsite', for: RUNS },
  { id: 'kit_check', label: '装備を並べ、大会の一覧と照らし合わせる', category: 'onsite', for: TRAIL },
  { id: 'drop_bag', label: 'ドロップバッグの中身・預ける時間・引き取りを確かめる', detail: 'ある大会のみ', category: 'onsite', for: LONG },
  { id: 'wave', label: 'スタート時刻と、受付・入場の締切を確かめる', category: 'onsite', for: HYROX },
  { id: 'warmup', label: 'ウォームアップの場所と、荷物の置き場所を確かめる', category: 'onsite', for: HYROX },
];

/** What to look up in the organiser's guide, for a race whose details nobody has recorded. */
export const GUIDE_CHECKS: Record<PrepKind, string> = {
  triathlon: '受付とバイク預託の時間、ギアバッグの種類、試泳、ウェットスーツの可否、エイドの補給品、レース後の引き取り',
  road: '受付の期限、スタートブロックと整列の締切、荷物預け、エイドの位置と補給品、会場への交通',
  'road-ultra': '受付の期限、関門の時刻、エイドの間隔と補給品、途中で受け取る荷物、会場への交通',
  trail: '必携装備、受付と装備検査、ドロップバッグ、エイドの間隔、関門の時刻、スタート地点への交通',
  hyrox: '自分のスタート時刻、受付の締切、使用重量、荷物の置き場所、ウォームアップの場所',
  other: '受付の期限、スタート時刻、荷物預け、会場への交通',
};

/** For the preparation timeline, three weeks out. */
export const GEAR_CHECK: Record<PrepKind, string> = {
  triathlon: 'バイクを整備し、輪行箱への分解と梱包、組み立てを一度練習する。サドルの高さを測って控えておく',
  road: 'レースで履くシューズを履き慣らし、ウェアとジェルの組み合わせを長い距離で試す',
  'road-ultra': '本番のシューズ・ウェア・補給の組み合わせを、長い時間の練習で試す',
  trail: '大会の必携装備をそろえ、ライト・防水ジャケット・ベストを本番と同じ荷物で試す',
  hyrox: 'シューズとウェアを本番と同じ組み合わせで試す。自分のカテゴリーの重量を確かめる',
  other: '本番で使う用具を一式そろえ、練習で試しておく',
};

/** And the day before. */
export const RACE_EVE: Record<PrepKind, string> = {
  triathlon: '受付とバイク・バッグの預け入れ。水温とウェットスーツの可否、トランジションの動線を確かめる',
  road: '受付を済ませ、スタートまでの移動手段、ブロックの締切、荷物預けを確かめる',
  'road-ultra': '受付を済ませ、関門の時刻とエイドの間隔、スタートまでの移動手段を確かめる',
  trail: '受付と装備の確認。ドロップバッグがあれば預け、スタート地点までの移動手段を確かめる',
  hyrox: '自分のスタート時刻と受付の締切を確かめ、会場の動線を下見する',
  other: '受付と当日の動線を確かめる',
};
