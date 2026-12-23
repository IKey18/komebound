import { plainDate } from '@/lib/day';
import type { ContextItem, Trust } from '@/lib/race-data/context';
import { splitConditions } from '@/lib/race-facts';
import { safeHttpUrl } from '@/lib/safe-url';
import Icon, { IconName } from './ui/Icon';
import { badge, link } from './ui/styles';

/**
 * One fact from the race database, with how far it can be trusted, the day it was read and
 * where. Unlike the generated text, these were read on the official page by hand, so
 * "confirmed" may be said; once a fact is past its re-check day it is shown as one to check
 * again (lib/race-facts.ts). No hooks: the plan page and the race page both use it.
 */

const STATES: Record<Trust, { label: string; tone: 'neutral' | 'caution'; icon?: IconName }> = {
  confirmed: { label: '確認済み', tone: 'neutral', icon: 'check' },
  none: { label: '該当なし', tone: 'neutral' },
  verify: { label: '要再確認', tone: 'caution', icon: 'alert' },
  conflict: { label: '情報が食い違い', tone: 'caution', icon: 'alert' },
  unknown: { label: '未確認', tone: 'caution', icon: 'alert' },
};

export function stateOf(item: ContextItem) {
  const state = STATES[item.trust];
  // "None" for a date means that none has been announced.
  return item.trust === 'none' && item.key === 'dates' ? { ...state, label: '未発表' } : state;
}

export function StateBadge({ item }: { item: ContextItem }) {
  const { label, tone, icon } = stateOf(item);
  return (
    <span className={badge(tone)}>
      {icon && <Icon name={icon} size={12} />}
      {label}
    </span>
  );
}

function Source({ url, children }: { url?: string; children: string }) {
  const safe = safeHttpUrl(url);
  if (!safe) return <span>{children}</span>;
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer" className={`${link} inline-flex min-h-[32px] items-center gap-1`}>
      {children}
      <Icon name="external" size={12} />
    </a>
  );
}

interface Props {
  item: ContextItem;
  /** Inside a card of small text, such as "大会の情報". */
  small?: boolean;
  /** For background such as the course, where a doubt is worth a word but not a warning. */
  quiet?: boolean;
}

/** The text and its evidence. The label and the badge are up to the caller's layout. */
export default function RecordFact({ item, small = false, quiet = false }: Props) {
  const checked = item.checkedOn && plainDate(item.checkedOn);
  const size = small ? 'text-sm' : 'text-base';
  return (
    <div className="min-w-0">
      {item.trust === 'conflict' ? (
        <ul className="space-y-1">
          {(item.claims ?? []).map((claim) => (
            <li key={`${claim.source}${claim.text}`} className={`${size} leading-relaxed text-ink`}>
              {claim.text}
              <span className="ml-2 text-sm text-muted">
                <Source url={claim.source}>{`${plainDate(claim.checkedOn)}の出典`}</Source>
              </span>
            </li>
          ))}
        </ul>
      ) : item.lines ? (
        <ul className="list-disc space-y-1 pl-5 marker:text-muted">
          {item.lines.map((line) => (
            <li key={line} className={`${size} leading-relaxed text-ink`}>
              {line}
            </li>
          ))}
        </ul>
      ) : item.text ? (
        <p className={`${size} leading-relaxed text-ink`}>{item.text}</p>
      ) : (
        // ConditionList links the official site once, below every condition.
        <p className={`${size} leading-relaxed text-ink`}>確認できていません</p>
      )}
      <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
        {item.trust === 'verify' && item.reason && <span className={quiet ? undefined : 'font-bold text-caution'}>{item.reason}</span>}
        {item.trust === 'conflict' && <span className="font-bold text-caution">情報源によって内容が違います。公式サイトで確かめてください</span>}
        {checked && item.trust !== 'conflict' && (
          <Source url={item.source}>{item.trust === 'verify' ? `${checked}時点の情報` : `${checked}に公式ページで確認`}</Source>
        )}
      </p>
    </div>
  );
}

interface ListProps {
  items: ContextItem[];
  /** Where to look for what nobody has checked: the race's official page, linked once below. */
  officialUrl?: string;
}

/** Each condition with its label, state and evidence: the plan's priority list and the race page. */
export function ConditionList({ items, officialUrl }: ListProps) {
  const { shown, unchecked } = splitConditions(items);
  const documents = items.find((item) => item.key === 'documents');
  return (
    <div className="space-y-4">
      {shown.length > 0 && (
        <dl className="space-y-4">
          {shown.map((item) => (
            <div key={item.key}>
              <dt className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
                {item.label}
                <StateBadge item={item} />
              </dt>
              <dd className="mt-1">
                <RecordFact item={item} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {(!documents || documents.trust === 'unknown') && (
        <p className="text-base leading-relaxed text-ink">
          受付では、申込の確認メール、QRコードや登録番号、パスポートなどの身分証を求められるのが一般的です。何が必要かは大会ごとに違うため、選手向けの案内で確かめてください。
        </p>
      )}
      {(unchecked.length > 0 || shown.some((item) => item.trust === 'unknown')) && (
        <div className="text-sm leading-relaxed text-muted">
          {unchecked.length > 0 && (
            <p>
              まだ確認していない項目：{unchecked.map((item) => item.label).join('、')}。「不要」という意味ではありません。
            </p>
          )}
          {officialUrl && <Source url={officialUrl}>大会の公式サイトで参加条件を確かめる</Source>}
        </div>
      )}
    </div>
  );
}
