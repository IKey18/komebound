import { BriefingInput } from '@/lib/types';
import Icon, { IconName } from './ui/Icon';
import { cardLink } from './ui/styles';

interface QuickLinksProps {
  raceName: string;
  input?: BriefingInput;
}

export default function QuickLinks({ raceName, input }: QuickLinksProps) {
  const departure = input?.departureCity ?? '';
  const flightQuery = departure
    ? `${departure}から${raceName}へのフライト`
    : `flights to ${raceName}`;
  const flightUrl = `https://www.google.com/search?q=${encodeURIComponent(flightQuery)}`;
  const hotelUrl = `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(raceName)}`;
  const eSIMUrl = 'https://www.airalo.com/';

  const links: { label: string; icon: IconName; url: string; sub: string }[] = [
    { label: 'フライト検索', icon: 'plane', url: flightUrl, sub: 'Google' },
    { label: 'ホテル検索', icon: 'bed', url: hotelUrl, sub: 'Booking.com' },
    { label: 'eSIM購入', icon: 'signal', url: eSIMUrl, sub: 'Airalo' },
  ];

  return (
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
  );
}
