import { AppItem } from '@/lib/types';
import Icon, { IconName } from './ui/Icon';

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

const storeLink =
  'inline-flex min-h-[36px] items-center rounded-md border border-control bg-surface px-2.5 text-xs font-bold text-ink hover:border-ink';

/** Apps worth installing. The links are store searches: the plan knows names, not store ids. */
export default function AppList({ items }: { items: AppItem[] }) {
  return (
    <ul className="mb-4 mt-2 grid gap-x-8 sm:grid-cols-2">
      {items.map((app) => (
        <li key={app.name} className="flex items-center gap-3 border-b border-line py-2.5">
          <Icon name={iconFor(app.name)} size={22} />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-ink">{app.name}</span>
            <span className="block text-xs text-muted">{app.purpose}</span>
          </span>
          <span className="no-print flex shrink-0 gap-1.5">
            {app.ios && (
              <a href={appStoreUrl(app.name)} target="_blank" rel="noopener noreferrer" className={storeLink}>
                iOS<span className="sr-only">：{app.name}をApp Storeで探す</span>
              </a>
            )}
            {app.android && (
              <a href={playStoreUrl(app.name)} target="_blank" rel="noopener noreferrer" className={storeLink}>
                Android<span className="sr-only">：{app.name}をGoogle Playで探す</span>
              </a>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
