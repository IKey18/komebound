import { ChecklistItem } from '@/lib/checklist';
import { card, checkbox } from './ui/styles';

interface Props {
  /** buildChecklist() for this race. */
  items: ChecklistItem[];
  checked: ReadonlySet<string>;
  onToggle: (id: string, done: boolean) => void;
  /** False when the browser refused to store the last change. */
  saved: boolean;
}

/** What the race asks for comes first and is named as such; the rest is general advice. */
const GROUPS: { category: ChecklistItem['category']; title: string; note?: string }[] = [
  { category: 'race', title: 'この大会で必要なもの', note: '大会の公式ページで確認した規定です。' },
  { category: 'task', title: '出発までに' },
  { category: 'pack', title: '持ち物' },
  { category: 'onsite', title: '現地に着いてから' },
];

export default function Checklist({ items, checked, onToggle, saved }: Props) {
  const done = items.filter((i) => checked.has(i.id)).length;
  const hasRaceItems = items.some((i) => i.category === 'race');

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
        {GROUPS.map(({ category, title, note }) => {
          const own = items.filter((i) => i.category === category);
          return own.length > 0 && <Group key={category} title={title} note={note} items={own} checked={checked} onToggle={onToggle} />;
        })}
      </div>
      <p className="border-t border-line p-5 text-xs leading-relaxed text-muted">
        {hasRaceItems
          ? '「この大会で必要なもの」以外は、競技ごとの一般的な準備です。'
          : '競技ごとの一般的な準備で、この大会の規定ではありません。必携のものは、大会の案内で確かめてください。'}
      </p>
    </div>
  );
}

interface GroupProps extends Pick<Props, 'items' | 'checked' | 'onToggle'> {
  title: string;
  note?: string;
}

function Group({ title, note, items, checked, onToggle }: GroupProps) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-bold text-ink">{title}</legend>
      {note && <p className="text-xs leading-relaxed text-muted">{note}</p>}
      {items.map((item) => {
        const done = checked.has(item.id);
        return (
          <label key={item.id} className="flex min-h-[44px] cursor-pointer items-start gap-3 py-2 lg:min-h-[36px]">
            <input
              type="checkbox"
              checked={done}
              onChange={(e) => onToggle(item.id, e.target.checked)}
              className={checkbox}
            />
            <span className="min-w-0 text-sm leading-snug">
              <span className={done ? 'text-muted line-through' : 'text-ink'}>{item.label}</span>
              {item.detail && !done && <span className="mt-0.5 block text-xs leading-relaxed text-muted">{item.detail}</span>}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
