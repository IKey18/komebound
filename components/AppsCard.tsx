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
              <div className="text-[10px] text-zinc-400 mb-2 leading-tight">{app.purpose}</div>
              <div className="flex items-center gap-1 text-[9px] uppercase tracking-wider">
                {app.ios && (
                  <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-semibold">iOS</span>
                )}
                {app.android && (
                  <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-semibold">And</span>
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
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500 mb-2">
            Sources
          </p>
          <ul className="space-y-1">
            {section.sources.map((src, i) => (
              <li key={i}>
                <a
                  href={src}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-lime-400/70 hover:text-lime-300 break-all transition-colors"
                >
                  {src}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
