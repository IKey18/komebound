import { formatClock, JetLagPlan as Plan } from '@/lib/jetlag-plan';
import Icon from './ui/Icon';
import { card } from './ui/styles';

interface Props {
  plan: Plan;
  arrivalDays: number;
}

/** Day-by-day sleep and light schedule for crossing time zones before a race. */
export default function JetLagPlan({ plan, arrivalDays }: Props) {
  const advance = plan.direction === 'advance';
  return (
    <div className={`${card} p-5`}>
      <div className="flex items-start gap-3 mb-4">
        <Icon name="moon" size={22} className="mt-0.5" />
        <div>
          <h3 className="text-base font-bold text-ink">
            体内時計を約{plan.shiftHours}時間{advance ? '前倒し' : '後ろ倒し'}
          </h3>
          <p className="text-sm text-muted mt-0.5">
            {advance ? '東回り：早寝早起きに寄せる' : '西回り：遅寝遅起きに寄せる'}。出発前に{plan.preShiftHours}
            時間ぶん動かしておく
          </p>
        </div>
      </div>

      <ol className="divide-y divide-line border-y border-line" aria-label="時差調整のスケジュール">
        {plan.days.map((day) => (
          <li key={day.label} className="py-3">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-sm font-bold text-ink">{day.label}</span>
              <span className="text-sm text-muted">{day.clock === 'japan' ? '日本時間' : '現地時間'}</span>
              <span className="ml-auto text-sm tabular-nums text-muted">
                就寝 <span className="font-bold text-ink">{day.bedtime}</span>
                <span className="mx-1.5 text-muted" aria-hidden>
                  /
                </span>
                起床 <span className="font-bold text-ink">{day.wake}</span>
              </span>
            </div>
            <p className="mt-1 text-sm text-muted leading-relaxed">{day.tip}</p>
          </li>
        ))}
      </ol>

      <p className="mt-4 rounded-md bg-sunken px-3 py-2.5 text-sm text-ink leading-relaxed">
        {plan.raceStartBodyHour !== undefined ? (
          <>
            {arrivalDays}日前入りだとレース当日もまだ約{plan.residualHours}時間ずれが残る見込み。現地6:00スタートは体感
            <strong className="text-ink">{formatClock(plan.raceStartBodyHour)}</strong>
            。早めの現地入りか、当日朝のルーティンを体感時間に合わせて組み立てる
          </>
        ) : (
          <>{arrivalDays}日前に現地入りすれば、レース当日までにほぼ現地時間に順応できる見込み</>
        )}
      </p>
      <p className="mt-3 text-xs leading-relaxed text-muted">
        健康な成人向けの一般的な目安です。睡眠や持病に不安がある場合は医師に相談してください。
      </p>
    </div>
  );
}
