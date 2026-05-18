'use client';

import { BriefingInput } from '@/lib/types';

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

  const links = [
    { label: 'フライト検索', icon: '✈️', url: flightUrl, sub: 'Google' },
    { label: 'ホテル検索', icon: '🏨', url: hotelUrl, sub: 'Booking.com' },
    { label: 'eSIM購入', icon: '📶', url: eSIMUrl, sub: 'Airalo' },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {links.map((link) => (
        <a
          key={link.label}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-zinc-700 bg-zinc-900/60 hover:border-lime-400/60 hover:bg-zinc-900 transition-all group"
        >
          <span className="text-lg">{link.icon}</span>
          <span>
            <span className="block text-sm font-bold text-white group-hover:text-lime-300 transition-colors">
              {link.label}
            </span>
            <span className="block text-[10px] uppercase tracking-widest text-zinc-500">
              {link.sub}
            </span>
          </span>
          <span className="text-zinc-600 group-hover:text-lime-400 transition-colors ml-1 text-sm">
            ↗
          </span>
        </a>
      ))}
    </div>
  );
}
