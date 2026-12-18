import { CriticalItem } from '@/lib/plan-view';
import Icon from './ui/Icon';
import { badge, link } from './ui/styles';

/** What can stop the trip, each marked as a rule or a recommendation, and as unconfirmed if it is. */
export default function CriticalInfo({ items }: { items: CriticalItem[] }) {
  return (
    <section id="critical" aria-labelledby="critical-heading" className="mt-10 scroll-mt-12 lg:scroll-mt-0">
      <h2 id="critical-heading" className="text-xl font-bold text-ink">
        優先して確認すること
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted">
        どれも確認済みの情報ではありません。手続きの前に、必ず公式の情報で確かめてください。
      </p>
      <ul className="mt-4 border-b border-line">
        {items.map((item) => (
          <li
            key={item.id}
            className="break-inside-avoid border-t border-line py-4 md:grid md:grid-cols-[13rem_minmax(0,1fr)] md:gap-x-6"
          >
            <div>
              <h3 className="text-base font-bold text-ink">{item.title}</h3>
              <p className="mt-1 flex flex-wrap gap-1.5">
                <span className={item.level === 'legal' ? 'rounded border border-ink bg-ink px-2 py-0.5 text-xs font-bold text-white' : badge()}>
                  {item.level === 'legal' ? '法律・規則' : '推奨'}
                </span>
                {item.unverified && (
                  <span className={badge('caution')}>
                    <Icon name="alert" size={12} />
                    未確認
                  </span>
                )}
              </p>
            </div>
            <div className="mt-2 md:mt-0">
              <p className="text-base leading-relaxed text-ink">{item.text}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 text-sm text-muted">
                <span>{item.basis}</span>
                {item.links?.map((l) => (
                  <a
                    key={l.url}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${link} inline-flex min-h-[32px] items-center gap-1.5`}
                  >
                    {l.label}
                    <Icon name="external" size={14} />
                  </a>
                ))}
                {item.section && (
                  <a href={`#section-${item.section}`} className={`${link} no-print inline-flex min-h-[32px] items-center`}>
                    詳しく見る
                  </a>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
