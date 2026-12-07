import iso from '@/data/country-iso.json';

const ISO: Record<string, string> = iso;

interface Props {
  /** Country name as used in the race directory, e.g. "New Zealand". */
  country: string;
  /** Height in px; width follows the 3:2 ratio. */
  size?: number;
  className?: string;
}

/**
 * Country flag as an SVG image. Emoji flags are not drawn on Windows (they show as two
 * letters), so the directory uses static SVGs from public/flags instead.
 */
export default function Flag({ country, size = 16, className = '' }: Props) {
  const code = ISO[country];
  if (!code) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny static SVG; next/image adds nothing here
    <img
      src={`/flags/${code.toLowerCase()}.svg`}
      alt=""
      aria-hidden
      width={Math.round((size * 3) / 2)}
      height={size}
      loading="lazy"
      className={'inline-block shrink-0 rounded-[2px] ring-1 ring-white/10 object-cover ' + className}
      style={{ width: Math.round((size * 3) / 2), height: size }}
    />
  );
}
