import Icon, { IconName } from './ui/Icon';
import { cardLink } from './ui/styles';

interface QuickLinksProps {
  /** The settled host town. Without it there is no search link: it would lead to a guess. */
  place?: { label: string; query: string };
  departureCity?: string;
}

export default function QuickLinks({ place, departureCity }: QuickLinksProps) {
  const links: { label: string; icon: IconName; url: string; sub: string }[] = [
    ...(place
      ? [
          {
            label: 'フライト検索',
            icon: 'plane' as const,
            url: `https://www.google.com/search?q=${encodeURIComponent(
              departureCity ? `${departureCity}から${place.label}へのフライト` : `${place.label}へのフライト`,
            )}`,
            sub: `Google・${place.label}`,
          },
          {
            label: 'ホテル検索',
            icon: 'bed' as const,
            url: `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(place.query)}`,
            sub: `Booking.com・${place.label}`,
          },
        ]
      : []),
    { label: 'eSIM購入', icon: 'signal', url: 'https://www.airalo.com/', sub: 'Airalo' },
  ];

  return (
    <>
      {!place && (
        <p className="mb-3 max-w-2xl text-sm leading-relaxed text-ink">
          開催地を確認できていないため、フライトとホテルの検索は表示していません。大会の公式サイトで会場を確かめてから予約してください。
        </p>
      )}
      <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
        {links.map((link) => (
          <a
            key={link.label}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${cardLink} flex items-center gap-3 px-4 py-2.5`}
          >
            <Icon name={link.icon} size={20} />
            <span className="flex-1">
              <span className="block text-sm font-bold text-ink">{link.label}</span>
              <span className="block text-xs text-muted">{link.sub}</span>
            </span>
            <Icon name="external" size={16} className="text-muted" />
          </a>
        ))}
      </div>
    </>
  );
}
