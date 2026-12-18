import { shortDate } from '@/lib/day';
import { Progress } from '@/lib/plan-view';
import { addDays, TimelineItem } from '@/lib/prep-timeline';
import { relativeLabel } from './PrepTimeline';
import Icon from './ui/Icon';
import { badge, button } from './ui/styles';

interface Props {
  items: TimelineItem[];
  progress: Progress;
  raceDay: Date | null;
  /** The race is over, so there is nothing left to prepare. */
  finished: boolean;
  /** False until the browser's date is known; the box then holds its place. */
  ready: boolean;
  onDone: (tasks: string[]) => void;
}

/** The one thing to do now, taken from the timeline and the checklist. */
export default function NextStep({ items, progress, raceDay, finished, ready, onDone }: Props) {
  const step = items[progress.next];
  const overdue = progress.states[progress.next] === 'overdue';

  return (
    <section aria-labelledby="next-heading" className="rounded-lg border border-ink bg-lime-soft p-5">
      <h2 id="next-heading" className="text-sm font-bold text-ink">
        次にやること
      </h2>
      <div aria-live="polite" className="min-h-[9.5rem]">
        {ready && !step && (
          <p className="mt-2 text-base leading-relaxed text-ink">
            {finished
              ? '大会は開催済みです。次回の準備は「条件を変えて作り直す」から始められます。'
              : '準備の予定はすべて終わっています。'}
          </p>
        )}
        {ready && step && (
          <>
            <p className="mt-2 text-2xl font-bold leading-snug text-ink">{step.title}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold tabular-nums text-ink">
              {raceDay ? `${shortDate(addDays(raceDay, -step.daysBefore))}まで` : null}
              <span className="font-normal text-muted">
                {step.deadline
                  ? 'エントリー締切'
                  : step.fixed
                    ? '入力した出発予定日'
                    : `レース${step.daysBefore === 0 ? '当日' : `の${relativeLabel(step.daysBefore)}`}が目安`}
              </span>
              {overdue && <span className={badge('caution')}>{step.deadline ? '締切日を過ぎています' : '目安の日を過ぎています'}</span>}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink">{step.detail}</p>
            {step.tasks && (
              <button type="button" onClick={() => onDone(step.tasks!)} className={`${button('primary')} no-print mt-4`}>
                <Icon name="check" />
                完了にする
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
