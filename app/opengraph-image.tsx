import { ImageResponse } from 'next/og';
import { BRAND, displayFont, Wordmark } from '@/lib/brand-image';

export const runtime = 'edge';
export const alt = 'KomeBound — 海外レースの遠征準備を、ひとつに。';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OG() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 80px',
          background: BRAND.forest,
          color: BRAND.white,
        }}
      >
        <Wordmark size={56} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 108, fontWeight: 700, lineHeight: 1.15 }}>世界を、</div>
          <div style={{ display: 'flex', fontSize: 108, fontWeight: 700, lineHeight: 1.15 }}>走りに行こう。</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', borderTop: `2px solid ${BRAND.line}`, paddingTop: 28 }}>
          <div style={{ display: 'flex', fontSize: 36, fontWeight: 700, color: BRAND.lime }}>海外レースの遠征準備を、ひとつに。</div>
          <div style={{ display: 'flex', fontSize: 28, marginTop: 10, color: BRAND.mutedOnDark }}>
            ビザ・移動・宿・食事・天気・機材輸送を1ページに
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: await displayFont('KOMEBOUND.') },
  );
}
