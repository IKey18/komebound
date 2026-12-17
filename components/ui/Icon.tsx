import type { SectionKey, Sport } from '@/lib/types';

/**
 * The app's only icon set: 24px grid, 1.75px stroke, round joins, current text colour.
 * Emoji are not used in the UI because every OS draws them differently.
 */
const PATHS = {
  alert: 'M12 4 2.8 20h18.4L12 4zM12 10v4.5M12 17.4v.1',
  arrowRight: 'M4 12h16M14 6l6 6-6 6',
  bed: 'M3 18v-5.5A2.5 2.5 0 0 1 5.5 10h13a2.5 2.5 0 0 1 2.5 2.5V18M3 15.5h18M5.5 10V6.5h13V10M10 10V8.5h4V10',
  bike: 'M6 18.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM18 18.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM6 15l3.5-7h6L18 15M9.5 8l3 7H6M12.5 15l3-7-.8-2.5h2.6M7.8 8H11',
  calendar: 'M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8',
  car: 'M4 16.5V12l2-5.5h12L20 12v4.5zM4 12h16M6 16.5v2.5M18 16.5v2.5M7.5 14.2h.1M16.4 14.2h.1',
  chevronDown: 'M6 9.5l6 6 6-6',
  chat: 'M4 5h16v11.5h-9L6.5 20v-3.5H4z',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5.3l3.5 2',
  close: 'M6 6l12 12M18 6 6 18',
  coin: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM8.8 8l3.2 4.5L15.2 8M12 12.5V17M9.5 13.2h5M9.5 15.4h5',
  dumbbell: 'M8 12h8M5.5 7.5H8v9H5.5zM16 7.5h2.5v9H16zM3 10v4M21 10v4',
  external: 'M9 5H5v14h14v-4M13 4.5h6.5V11M19 5l-8 8',
  file: 'M6 3.5h8l4.5 4.5v12.5H6zM13.5 3.5v5h5M9 13h6M9 16.5h6',
  filter: 'M4 7h16M7 12h10M10 17h4',
  flag: 'M5.5 21V4M5.5 4.5h13l-2.8 4 2.8 4h-13',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3.3 9.5h17.4M3.3 14.5h17.4M12 3c-5 5.5-5 12.5 0 18M12 3c5 5.5 5 12.5 0 18',
  grid: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1',
  list: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.1M4.5 12h.1M4.5 17.5h.1',
  luggage: 'M5 8h14v11.5H5zM9 8V4.5h6V8M9.5 11.5V16M14.5 11.5V16',
  medical: 'M4 4h16v16H4zM12 8v8M8 12h8',
  menu: 'M4 7h16M4 12h16M4 17h16',
  moon: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z',
  mountain: 'M2.5 19 9.5 6l4 7.5 2-3L21.5 19zM7.5 9.8l2 1.7 2-1.7',
  passport: 'M5 3h14v18H5zM12 13.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM9 17h6',
  phone: 'M7 2.5h10v19H7zM11 18.5h2',
  pin: 'M12 21.5c4.5-4.8 6.8-8.3 6.8-11.3a6.8 6.8 0 0 0-13.6 0c0 3 2.3 6.5 6.8 11.3zM12 12.6a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  plane: 'M3 13.5 21 4l-4.5 16-4.5-6.5zM12 13.5 21 4M12 13.5V19l2.2-2.8',
  plug: 'M9 3v5M15 3v5M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0zM12 17v4',
  plus: 'M12 5v14M5 12h14',
  refresh: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 3.5v4h-4',
  ruler: 'M3 8.5h18v7H3zM7 8.5V12M11 8.5v2.5M15 8.5V12M19 8.5v0',
  run: 'M14.5 5.6a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM6 10.5 9.5 7.5l4 1L11 14l3.5 2.5L13.5 21M11 14l-1.5 3.5H5M13.5 8.5l2 3H19',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.3 15.3 20.5 20.5',
  share: 'M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5V20h14v-7.5',
  signal: 'M5 19v-4M10 19v-7.5M15 19V8.5M20 19V5',
  thermometer: 'M9.5 13.8V5a2.5 2.5 0 0 1 5 0v8.8a4.3 4.3 0 1 1-5 0zM12 9v7.5',
  tip: 'M3 13.5h4l3.5 1.5H14a1.5 1.5 0 0 1 0 3H9.5M14.5 16.5l5-2.5M3 19.5h4l3 1.2h4.5l6-4.2M14 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  utensils: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7.5h-2.5c0-5.5 1-9 2.5-10.5z',
  wallet: 'M4 6.5h14.5V10M4 6.5V19h16.5V10H6a2 2 0 0 1-2-2zM16.5 14.5h.1',
  waves: 'M3 8.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 17.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0',
} as const;

export type IconName = keyof typeof PATHS;

export const SPORT_ICONS: Record<Sport, IconName> = {
  triathlon: 'waves',
  marathon: 'run',
  hyrox: 'dumbbell',
  ultramarathon: 'mountain',
  other: 'flag',
};

export const SECTION_ICONS: Record<SectionKey, IconName> = {
  visa: 'passport',
  flight: 'plane',
  accommodation: 'bed',
  food: 'utensils',
  weather: 'thermometer',
  equipment: 'luggage',
  currency: 'wallet',
  safety: 'alert',
  apps: 'phone',
};

interface Props {
  name: IconName;
  size?: number;
  className?: string;
}

/** Always decorative: the text next to it (or the control's aria-label) carries the meaning. */
export default function Icon({ name, size = 18, className = '' }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
