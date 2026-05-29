import { BriefingSection } from '@/lib/types';

const APP_ICON_MAP: Record<string, string> = {
  grab: '🚖',
  uber: '🚗',
  lyft: '🚗',
  bolt: '🚖',
  didi: '🚖',
  ola: '🚖',
  gojek: '🛺',
  be: '🛺',
  'google maps': '🗺️',
  'apple maps': '🗺️',
  citymapper: '🚇',
  rome2rio: '🚆',
  'google translate': '🌐',
  papago: '🌐',
  deepl: '🌐',
  whatsapp: '💬',
  line: '💚',
  wechat: '💬',
  telegram: '✈️',
  signal: '🔒',
  paypal: '💳',
  paypay: '💳',
  alipay: '💳',
  'wechat pay': '💳',
  apple: '💳',
  'apple pay': '💳',
  'google pay': '💳',
  'xe currency': '💱',
  wise: '💱',
  revolut: '💱',
  airbnb: '🏠',
  booking: '🏨',
  agoda: '🏨',
  expedia: '🛫',
  trip: '🛫',
  klook: '🎟️',
  getyourguide: '🎟️',
  garmin: '⌚',
  strava: '🏃',
  trainingpeaks: '📈',
  yelp: '🍽️',
  tripadvisor: '🦉',
};

function iconFor(name: string): string {
  const key = name.toLowerCase().trim();
  if (APP_ICON_MAP[key]) return APP_ICON_MAP[key];
  for (const k of Object.keys(APP_ICON_MAP)) {
    if (key.includes(k)) return APP_ICON_MAP[k];
  }
  return '📱';
}

function appStoreUrl(name: string) {
  return `https://apps.apple.com/search?term=${encodeURIComponent(name)}`;
}
function playStoreUrl(name: string) {
  return `https://play.google.com/store/search?q=${encodeURIComponent(name)}&c=apps`;
}

interface Props {
  section: BriefingSection;
}

export default function AppsCard({ section }: Props) {
  const items = section.items || [];

  return (
    <div className="group relative bg-zinc-900/60 backdrop-blur rounded-xl border border-zinc-800 hover:border-lime-400/40 p-6 transition-all duration-300 md:col-span-2">
      <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-lime-400/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      <h2 className="text-base font-bold text-white mb-4 tracking-tight">
        {section.title}
      </h2>

      {items.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((app, i) => (
            <div
              key={i}
              className="flex flex-col items-center text-center p-3 rounded-lg bg-zinc-950/60 border border-zinc-800 hover:border-lime-400/40 transition-all"
            >
              <div className="text-3xl mb-2 leading-none">{iconFor(app.name)}</div>
              <div className="text-sm font-bold text-white mb-1 leading-tight">{app.name}</div>
              <div className="text-[10px] text-zinc-400 mb-3 leading-tight line-clamp-2 min-h-[2.4em]">
                {app.purpose}
              </div>
              <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider mt-auto">
                {app.ios && (
                  <a
                    href={appStoreUrl(app.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white font-semibold transition-colors"
                    title="App Store で検索"
                  >
                    iOS
                  </a>
                )}
                {app.android && (
                  <a
                    href={playStoreUrl(app.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white font-semibold transition-colors"
                    title="Play Store で検索"
                  >
                    Play
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">
          {section.content}
        </div>
      )}

      {section.sources && section.sources.length > 0 && (
        <div className="mt-5 pt-4 border-t border-zinc-800">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-3">
            Sources · {section.sources.length}
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {section.sources.map((src, i) => {
              let host = src;
              try {
                host = new URL(src).hostname.replace(/^www\./, '');
              } catch {
                // not a URL
              }
              const favicon = `https://www.google.com/s2/favicons?domain=${host}&sz=32`;
              return (
                <li key={i}>
                  <a
                    href={src}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-zinc-800 bg-zinc-900/60 text-xs text-zinc-300 hover:border-lime-400/50 hover:text-white hover:bg-zinc-900 transition-all"
                    title={src}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={favicon} alt="" width={14} height={14} className="rounded-sm" loading="lazy" />
                    <span className="truncate max-w-[200px]">{host}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
