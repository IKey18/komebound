import { formatClock, JetLagPlan as Plan } from '@/lib/jetlag-plan';

interface Props {
  plan: Plan;
  arrivalDays: number;
}

/** Day-by-day sleep and light schedule for crossing time zones before a race. */
export default function JetLagPlan({ plan, arrivalDays }: Props) {
  const advance = plan.direction === 'advance';
  return (
    <div className="rounded-2xl border border-violet-400/25 bg-violet-400/[0.04] p-5">
      <div className="flex items-start gap-3 mb-4">
        <span className="text-xl" aria-hidden>
          🌙
        </span>
        <div>
          <p className="text-sm font-black text-white">
            体内時計を約{plan.shiftHours}時間{advance ? '前倒し' : '後ろ倒し'}
          </p>
          <p className="text-xs text-zinc-400 mt-0.5">
            {advance ? '東回り：早寝早起きに寄せる' : '西回り：遅寝遅起きに寄せる'}。出発前に{plan.preShiftHours}
            時間ぶん動かしておく
          </p>
        </div>
      </div>

      <ol className="divide-y divide-zinc-800/80 border-y border-zinc-800/80" aria-label="時差調整のスケジュール">
        {plan.days.map((day) => (
          <li key={day.label} className="py-3">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-xs font-bold text-zinc-200">{day.label}</span>
              <span className="text-[10px] text-zinc-400">{day.clock === 'japan' ? '日本時間' : '現地時間'}</span>
              <span className="ml-auto text-xs tabular-nums text-zinc-400">
                就寝 <span className="font-black text-violet-300">{day.bedtime}</span>
                <span className="mx-1.5 text-zinc-600" aria-hidden>
                  /
                </span>
                起床 <span className="font-black text-violet-300">{day.wake}</span>
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-400 leading-relaxed">{day.tip}</p>
          </li>
        ))}
      </ol>

      <p className="mt-4 rounded-lg bg-zinc-900/70 border border-zinc-800 px-3 py-2.5 text-xs text-zinc-300 leading-relaxed">
        {plan.raceStartBodyHour !== undefined ? (
          <>
            {arrivalDays}日前入りだとレース当日もまだ約{plan.residualHours}時間ずれが残る見込み。現地6:00スタートは体感
            <strong className="text-white">{formatClock(plan.raceStartBodyHour)}</strong>
            。早めの現地入りか、当日朝のルーティンを体感時間に合わせて組み立てる
          </>
        ) : (
          <>{arrivalDays}日前に現地入りすれば、レース当日までにほぼ現地時間に順応できる見込み</>
        )}
      </p>
      <p className="mt-2 text-[11px] text-zinc-400">
        健康な成人向けの一般的な目安です。睡眠や持病に不安がある場合は医師に相談してください。
      </p>
    </div>
  );
}
