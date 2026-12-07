import { JetLag } from './travel';

/**
 * A day-by-day plan for moving the body clock, following the usual pre-adjustment
 * approach: shift sleep by about an hour a day for the last few days at home, then use
 * light at the destination (morning light to advance, evening light to delay). Numbers are
 * rules of thumb for healthy adults, not medical advice; the UI says so.
 */

export interface JetLagDay {
  /** e.g. "出発3日前", "到着日" */
  label: string;
  /** Which clock the times are in. */
  clock: 'japan' | 'local';
  bedtime: string;
  wake: string;
  tip: string;
}

export interface JetLagPlan {
  direction: 'advance' | 'delay';
  shiftHours: number;
  /** Hours moved before leaving Japan. */
  preShiftHours: number;
  days: JetLagDay[];
  /** Hours still unadapted on race morning (0 = adapted). */
  residualHours: number;
  /** Body-clock hour at a 06:00 local start, when not yet adapted. */
  raceStartBodyHour?: number;
}

const BASE_BED = 23;
const BASE_WAKE = 7;
const RACE_START = 6;
/** Rough adaptation speed at the destination with good light habits. */
const HOURS_PER_DAY = 1;

function clockLabel(hour: number): string {
  const h = ((Math.round(hour * 2) / 2) % 24 + 24) % 24;
  const whole = Math.floor(h);
  return `${String(whole).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;
}

export function buildJetLagPlan(lag: JetLag | undefined, arrivalDays: number): JetLagPlan | null {
  if (!lag || lag.direction === 'none') return null;
  const advance = lag.direction === 'advance';
  const sign = advance ? -1 : 1; // advance = earlier
  const preShiftHours = Math.min(3, Math.floor(lag.shiftHours));

  const days: JetLagDay[] = [];
  for (let i = 1; i <= preShiftHours; i++) {
    const before = preShiftHours - i + 1;
    days.push({
      label: `出発${before}日前`,
      clock: 'japan',
      bedtime: clockLabel(BASE_BED + sign * i),
      wake: clockLabel(BASE_WAKE + sign * i),
      tip: advance
        ? i === 1
          ? '起きたらすぐ明るい光を浴びる。夜は照明とスマホを暗めに'
          : '朝の光を浴びる。夕方以降のカフェインは避ける'
        : i === 1
          ? '夜は明るい部屋で過ごす。朝はカーテンを閉めたまま少し長く眠る'
          : '夕方〜夜に光を浴びる。朝の強い光は避ける',
    });
  }

  days.push({
    label: '移動日',
    clock: 'local',
    bedtime: clockLabel(BASE_BED),
    wake: clockLabel(BASE_WAKE),
    tip: '搭乗したら時計を現地時間に。機内では現地の夜に合わせて眠り、水分をこまめに取る',
  });
  days.push({
    label: '到着日〜',
    clock: 'local',
    bedtime: clockLabel(BASE_BED),
    wake: clockLabel(BASE_WAKE),
    tip: advance
      ? '午前中に屋外で光を浴びる。眠くても昼寝は20分まで。夜は光を控える'
      : '午後〜夕方に屋外で光を浴びる。早朝の強い光は避ける。昼寝は20分まで',
  });

  const residualHours = Math.max(0, lag.shiftHours - preShiftHours - arrivalDays * HOURS_PER_DAY);
  return {
    direction: lag.direction,
    shiftHours: lag.shiftHours,
    preShiftHours,
    days,
    residualHours,
    // Eastward the body clock lags local time; westward it runs ahead.
    raceStartBodyHour: residualHours > 0 ? RACE_START + sign * residualHours : undefined,
  };
}

export { clockLabel as formatClock };
