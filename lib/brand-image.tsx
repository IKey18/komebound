import { ImageResponse } from 'next/og';

/** Colours of the generated images. next/og cannot read the CSS tokens in globals.css. */
export const BRAND = { forest: '#182620', lime: '#BCE36D', white: '#FFFFFF', mutedOnDark: '#B2BEB7', line: '#3A4A42' };

type Font = NonNullable<ConstructorParameters<typeof ImageResponse>[1]>['fonts'];

/**
 * Barlow Condensed for Latin text in shared images, reduced to the letters that are used.
 * Google Fonts is where next/font gets it at build time too. If it cannot be reached the image
 * is still drawn, in the default font.
 */
export async function displayFont(text: string): Promise<Font> {
  const load = async (style: 'normal' | 'italic') => {
    const axis = `ital,wght@${style === 'italic' ? 1 : 0},700`;
    const letters = [...new Set(text)].join('');
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=Barlow+Condensed:${axis}&text=${encodeURIComponent(letters)}`,
      { signal: AbortSignal.timeout(3000) },
    ).then((r) => r.text());
    const url = css.match(/src: url\(([^)]+)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) throw new Error('No usable font file');
    return { name: 'Display', data: await fetch(url, { signal: AbortSignal.timeout(3000) }).then((r) => r.arrayBuffer()), weight: 700 as const, style };
  };
  try {
    return await Promise.all([load('normal'), load('italic')]);
  } catch {
    return undefined;
  }
}

export function Wordmark({ size }: { size: number }) {
  return (
    <div style={{ display: 'flex', fontFamily: 'Display', fontStyle: 'italic', fontWeight: 700, fontSize: size, color: BRAND.white }}>
      KOMEBOUND.
    </div>
  );
}

/** The app icon: the K and the full stop of the wordmark. Drawn, so it needs no font. */
export function AppIcon() {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', background: BRAND.forest }}>
      <svg width="100%" height="100%" viewBox="0 0 100 100">
        <path d="M26 20h15l-4.2 23.5L56 20h17L49.5 47.5 61 80H45.5L38 57l-4.2 4.8L30.5 80h-15z" fill={BRAND.white} />
        <path d="M69.3 65h15l-2.7 15h-15z" fill={BRAND.lime} />
      </svg>
    </div>
  );
}
