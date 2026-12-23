import { dangerText, dangerTitle, RaceDanger } from '@/lib/danger';
import Icon from './ui/Icon';
import { link } from './ui/styles';

/** Said before anything that could lead to a booking. */
export default function DangerNotice({ danger, className = '' }: { danger: RaceDanger; className?: string }) {
  return (
    <div role="note" aria-label="危険情報" className={`flex max-w-2xl items-start gap-3 rounded-lg bg-caution-soft p-4 ${className}`}>
      <Icon name="alert" size={20} className="mt-0.5 text-caution" />
      <div className="min-w-0">
        <p className="text-base font-bold text-caution">{dangerTitle(danger)}</p>
        <p className="mt-1 text-sm leading-relaxed text-ink">{dangerText(danger)}</p>
        <a
          href={danger.source}
          target="_blank"
          rel="noopener noreferrer"
          className={`${link} mt-1 inline-flex min-h-[40px] items-center gap-1.5 text-sm`}
        >
          外務省のページで最新の情報を見る
          <Icon name="external" size={14} />
        </a>
      </div>
    </div>
  );
}
