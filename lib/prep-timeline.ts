import { GEAR_CHECK, GUIDE_CHECKS, PrepKind, RACE_EVE } from './athlete-prep';
import { JetLag } from './travel';

export interface TimelineItem {
  /** Days before race day (0 = race day, negative = after). */
  daysBefore: number;
  title: string;
  detail: string;
  tag: 'entry' | 'travel' | 'gear' | 'body' | 'race';
  /** Checklist items (components/Checklist.tsx) that complete this step. */
  tasks?: string[];
  /** The date is a real deadline from the plan, not a rule of thumb. */
  deadline?: boolean;
  /** The date was entered by the traveller, not counted back from the race. */
  fixed?: boolean;
}

interface TimelineOptions {
  kind: PrepKind;
  jetLag?: JetLag;
  arrivalDays: number;
  /** Short entry requirement (e.g. ESTA) for the host country, if known. */
  entrySummary?: string;
}

/**
 * A prep plan counted back from race day. Items depend on the kind of race and, when the race is
 * known, on the time difference and the host country's entry requirement.
 */
export function buildPrepTimeline({ kind, jetLag, arrivalDays, entrySummary }: TimelineOptions): TimelineItem[] {
  const items: TimelineItem[] = [
    {
      daysBefore: 120,
      title: '宿を押さえる',
      detail:
        kind === 'triathlon'
          ? 'スイム会場・トランジション・フィニッシュの位置を見て選ぶ。近い宿から埋まるため、取り消せる条件で先に確保'
          : 'スタートと受付の場所を見て選ぶ。近い宿から埋まるため、取り消せる条件で先に確保',
      tag: 'travel',
      tasks: ['hotel'],
    },
    {
      daysBefore: 90,
      title: '航空券を予約',
      detail:
        kind === 'triathlon'
          ? 'バイクを運ぶか現地で借りるかを先に決める。運ぶなら、航空会社ごとの条件と料金を比べてから便を選ぶ'
          : '到着日はレースの' + arrivalDays + '日前を目安に',
      tag: 'travel',
      tasks: kind === 'triathlon' ? ['flight', 'bike_ship'] : ['flight'],
    },
    {
      daysBefore: 60,
      title: '海外旅行保険',
      detail: 'レース中の事故・救急搬送が補償対象かを確認（競技中は対象外の保険もある）',
      tag: 'travel',
      tasks: ['insurance'],
    },
    {
      daysBefore: 30,
      title: '入国手続き・決済・通信',
      detail: `${entrySummary ? entrySummary + '。' : '入国条件を公式で確認。'}クレジットカード2枚とeSIMを用意`,
      tag: 'entry',
      tasks: ['visa', 'forex', 'esim'],
    },
    { daysBefore: 21, title: '機材の最終準備', detail: GEAR_CHECK[kind], tag: 'gear', ...(kind === 'triathlon' && { tasks: ['bike_service', 'bike_fit'] }) },
    {
      daysBefore: 14,
      title: '大会の選手向け案内を読む',
      detail: `確かめること：${GUIDE_CHECKS[kind]}。公開は大会の直前になることも多い`,
      tag: 'race',
      tasks: ['guide'],
    },
  ];

  if (jetLag && jetLag.direction !== 'none') {
    const advance = jetLag.direction === 'advance';
    items.push({
      daysBefore: arrivalDays + 3,
      title: '時差調整を始める',
      detail: `体内時計を約${jetLag.shiftHours}時間${advance ? '前倒し' : '後ろ倒し'}する必要がある。出発3日前から毎日1時間ずつ${
        advance ? '早寝早起き' : '遅寝遅起き'
      }に。完全な順応には約${jetLag.adaptationDays}日`,
      tag: 'body',
    });
  }

  items.push(
    {
      daysBefore: 7,
      title: '補給食・常備薬をパッキング',
      detail: '使い慣れたジェルやサプリは現地で手に入らないことが多い。肉エキス入り食品は持ち込み禁止の国もある',
      tag: 'gear',
      tasks: ['nutrition', 'first_aid'],
    },
    {
      daysBefore: arrivalDays,
      title: '現地入り',
      detail: jetLag && jetLag.shiftHours >= 3
        ? `体内時計で約${jetLag.shiftHours}時間のずれ。到着日は日光を浴びて現地時間で過ごす`
        : '移動の疲れを抜くため、軽いジョグで体をほぐす',
      tag: 'travel',
    },
    {
      daysBefore: 3,
      title: 'カーボローディング',
      detail: '1日に体重1kgあたり8–10gの炭水化物が目安。現地で食べ慣れた主食を確保（米・パスタ）',
      tag: 'body',
    },
    { daysBefore: 1, title: '受付・前日準備', detail: RACE_EVE[kind], tag: 'race', tasks: ['checkin'] },
    { daysBefore: 0, title: 'レース当日', detail: '朝食はスタート3時間前まで。普段どおりのルーティンで', tag: 'race' },
    {
      daysBefore: -1,
      title: 'リカバリーと帰国準備',
      detail:
        kind === 'triathlon'
          ? 'バイクを分解して梱包。帰国便の預け入れ手続きは早めにカウンターへ'
          : '軽い散歩で血流を促す。帰国便では着圧ソックスと水分補給を',
      tag: 'body',
    },
  );

  // Same-day items keep their insertion order (stable sort).
  return items.sort((a, b) => b.daysBefore - a.daysBefore);
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}
