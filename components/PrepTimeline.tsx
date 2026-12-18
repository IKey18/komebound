import { shortDate } from '@/lib/day';
import { Progress } from '@/lib/plan-view';
import { addDays, TimelineItem } from '@/lib/prep-timeline';
import Icon from './ui/Icon';
import { badge } from './ui/styles';

const TAG_LABEL: Record<TimelineItem['tag'], string> = {
  entry: '手続き',
  travel: '移動・宿',
  gear: '機材',
  body: 'コンディション',
  race: 'レース',
};

export function relativeLabel(daysBefore: number): string {
  if (daysBefore === 0) return 'RACE DAY';
  return daysBefore > 0 ? `${daysBefore}日前` : `${-daysBefore}日後`;
}

interface Props {
  items: TimelineItem[];
  arrivalDays: number;
  /** Without it, steps only say how many days before the race they are. */
  raceDay?: Date | null;
  /** Which steps are done and which is next. Left out on race pages, which have no plan. */
  progress?: Progress;
}

/** Preparation counted back from race day, split where the trip itself changes stage. */
export default function PrepTimeline({ items, arrivalDays, raceDay, progress }: Props) {
  const stages = [
    { title: '出発前の準備', has: (d: number) => d > arrivalDays },
    { title: '現地入りから前日まで', has: (d: number) => d <= arrivalDays && d > 0 },
    { title: 'レース当日', has: (d: number) => d === 0 },
    { title: 'レース後・帰国', has: (d: number) => d < 0 },
  ];

  return (
    <div className="space-y-6">
      {stages.map((stage) => {
        const steps = items.map((item, i) => ({ item, i })).filter(({ item }) => stage.has(item.daysBefore));
        if (steps.length === 0) return null;
        return (
          <div key={stage.title}>
            <p className="mb-1 text-sm font-bold text-ink">{stage.title}</p>
            <ol aria-label={stage.title}>
              {steps.map(({ item, i }, n) => (
                <Step
                  key={`${item.daysBefore}-${item.title}`}
                  item={item}
                  date={raceDay ? addDays(raceDay, -item.daysBefore) : null}
                  state={progress?.states[i] ?? 'upcoming'}
                  next={progress?.next === i}
                  last={n === steps.length - 1}
                />
              ))}
            </ol>
          </div>
        );
      })}
    </div>
  );
}

interface StepProps {
  item: TimelineItem;
  date: Date | null;
  state: Progress['states'][number];
  next: boolean;
  last: boolean;
}

function Step({ item, date, state, next, last }: StepProps) {
  const race = item.daysBefore === 0;
  const quiet = state === 'done' || state === 'past';

  return (
    <li className="grid grid-cols-[4.5rem_1.25rem_minmax(0,1fr)] gap-x-2 break-inside-avoid">
      <div className="pt-3 text-right tabular-nums">
        <p className={`text-sm font-bold leading-5 ${quiet ? 'text-muted' : 'text-ink'}`}>
          {date ? shortDate(date) : relativeLabel(item.daysBefore)}
        </p>
        {date && <p className="text-xs leading-5 text-muted">{relativeLabel(item.daysBefore)}</p>}
      </div>

      <div className="relative" aria-hidden>
        <span className={`absolute left-1/2 top-0 w-px -translate-x-1/2 bg-control ${last ? 'h-6' : 'h-full'}`} />
        <span
          className={
            'absolute left-1/2 top-3.5 flex h-4 w-4 -translate-x-1/2 items-center justify-center rounded-full border-2 ' +
            (state === 'done'
              ? 'border-ink bg-ink text-white'
              : race || next
                ? 'border-ink bg-lime'
                : quiet
                  ? 'border-control bg-control'
                  : 'border-ink bg-paper')
          }
        >
          {state === 'done' && <Icon name="check" size={10} />}
        </span>
      </div>

      <div className={`mb-1 rounded-md px-3 py-2.5 ${next ? 'bg-lime-soft' : ''}`}>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className={`text-base font-bold leading-6 ${quiet ? 'text-muted' : 'text-ink'}`}>{item.title}</p>
          <span className="text-xs text-muted">{TAG_LABEL[item.tag]}</span>
          {next && <span className={badge('accent')}>次にやること</span>}
          {item.deadline && <span className={badge()}>締切</span>}
          {state === 'done' && <span className="text-xs font-bold text-muted">完了</span>}
          {state === 'overdue' && <span className={badge('caution')}>{item.deadline ? '締切日を過ぎています' : '目安の日を過ぎています'}</span>}
        </div>
        <p className="mt-0.5 text-sm leading-relaxed text-muted">{item.detail}</p>
      </div>
    </li>
  );
}
