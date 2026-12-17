import { ChecklistItem, checklistFor } from '@/lib/checklist';
import { Sport } from '@/lib/types';
import { card, checkbox } from './ui/styles';

interface Props {
  sport: Sport;
  checked: ReadonlySet<string>;
  onToggle: (id: string, done: boolean) => void;
  /** False when the browser refused to store the last change. */
  saved: boolean;
}

export default function Checklist({ sport, checked, onToggle, saved }: Props) {
  const items = checklistFor(sport);
  const done = items.filter((i) => checked.has(i.id)).length;

  return (
    <div className={card}>
      <div className="border-b border-line p-5">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-base font-bold text-ink">チェックリスト</h3>
          <p className="shrink-0 text-sm font-bold tabular-nums text-ink">
            {done} / {items.length} 完了
          </p>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded bg-sunken" aria-hidden>
          <div className="h-full bg-moss" style={{ width: `${(done / items.length) * 100}%` }} />
        </div>
        <p role="status" className={`no-print mt-3 text-xs leading-relaxed ${saved ? 'text-muted' : 'font-bold text-danger'}`}>
          {saved
            ? 'チェックはこの端末のブラウザに保存されます。共有した相手には見えません。'
            : 'このブラウザには保存できませんでした。ページを閉じるとチェックは消えます。'}
        </p>
      </div>

      <div className="grid gap-6 p-5 sm:grid-cols-2 lg:grid-cols-1">
        <Group title="出発までに" items={items.filter((i) => i.category === 'task')} checked={checked} onToggle={onToggle} />
        <Group title="持ち物" items={items.filter((i) => i.category === 'pack')} checked={checked} onToggle={onToggle} />
      </div>
    </div>
  );
}

interface GroupProps extends Pick<Props, 'checked' | 'onToggle'> {
  title: string;
  items: ChecklistItem[];
}

function Group({ title, items, checked, onToggle }: GroupProps) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-bold text-ink">{title}</legend>
      {items.map((item) => {
        const done = checked.has(item.id);
        return (
          <label key={item.id} className="flex min-h-[44px] cursor-pointer items-center gap-3 py-1 lg:min-h-[36px]">
            <input
              type="checkbox"
              checked={done}
              onChange={(e) => onToggle(item.id, e.target.checked)}
              className={checkbox}
            />
            <span className={`text-sm leading-snug ${done ? 'text-muted line-through' : 'text-ink'}`}>{item.label}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
