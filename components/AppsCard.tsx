import { BriefingSection } from '@/lib/types';
import { plainTitle } from '@/lib/text';
import SourceChips from './SourceChips';
import Icon, { IconName, SECTION_ICONS } from './ui/Icon';
import { card } from './ui/styles';

const APP_ICON_MAP: Record<string, IconName> = {
  grab: 'car',
  uber: 'car',
  lyft: 'car',
  bolt: 'car',
  didi: 'car',
  ola: 'car',
  gojek: 'car',
  be: 'car',
  'google maps': 'pin',
  'apple maps': 'pin',
  citymapper: 'pin',
  rome2rio: 'pin',
  'google translate': 'globe',
  papago: 'globe',
  deepl: 'globe',
  whatsapp: 'chat',
  line: 'chat',
  wechat: 'chat',
  telegram: 'chat',
  signal: 'chat',
  paypal: 'wallet',
  paypay: 'wallet',
  alipay: 'wallet',
  'wechat pay': 'wallet',
  apple: 'wallet',
  'apple pay': 'wallet',
  'google pay': 'wallet',
  'xe currency': 'coin',
  wise: 'coin',
  revolut: 'coin',
  airbnb: 'bed',
  booking: 'bed',
  agoda: 'bed',
  expedia: 'plane',
  trip: 'plane',
  klook: 'flag',
  getyourguide: 'flag',
  garmin: 'clock',
  strava: 'run',
  trainingpeaks: 'run',
  yelp: 'utensils',
  tripadvisor: 'utensils',
};

function iconFor(name: string): IconName {
  const key = name.toLowerCase().trim();
  if (APP_ICON_MAP[key]) return APP_ICON_MAP[key];
  for (const k of Object.keys(APP_ICON_MAP)) {
    if (key.includes(k)) return APP_ICON_MAP[k];
  }
  return 'phone';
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
    <div className={`group ${card} p-5 md:col-span-2`}>
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
        <Icon name={SECTION_ICONS.apps} size={20} />
        {plainTitle(section.title)}
      </h2>

      {items.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((app, i) => (
            <div
              key={i}
              className="flex flex-col items-center text-center p-3 rounded-lg bg-surface border border-line hover:border-ink transition-all"
            >
              <Icon name={iconFor(app.name)} size={24} className="mb-2" />
              <div className="text-sm font-bold text-ink mb-1 leading-tight">{app.name}</div>
              <div className="text-xs text-muted mb-3 leading-tight line-clamp-2 min-h-[2.4em]">
                {app.purpose}
              </div>
              <div className="flex items-center gap-1 text-xs mt-auto">
                {app.ios && (
                  <a
                    href={appStoreUrl(app.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[28px] items-center rounded border border-control bg-surface px-2 text-xs font-bold text-ink transition-colors hover:border-ink"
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
                    className="inline-flex min-h-[28px] items-center rounded border border-control bg-surface px-2 text-xs font-bold text-ink transition-colors hover:border-ink"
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
        <div className="text-sm text-ink whitespace-pre-wrap leading-relaxed">
          {section.content}
        </div>
      )}

      <SourceChips sources={section.sources} />
    </div>
  );
}
