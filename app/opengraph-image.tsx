import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'RaceReady — 海外レース遠征プラン';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OG() {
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
          background: '#09090b',
          backgroundImage:
            'radial-gradient(ellipse at top left, rgba(163, 230, 53, 0.14), transparent 60%), radial-gradient(ellipse at bottom right, rgba(34, 211, 238, 0.10), transparent 60%)',
          color: '#fafafa',
          fontFamily: '"Segoe UI", system-ui, -apple-system, sans-serif',
        }}
      >
        {/* Top: badge + brand */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 18px',
              borderRadius: 999,
              border: '1px solid rgba(163, 230, 53, 0.4)',
              background: 'rgba(163, 230, 53, 0.06)',
              fontSize: 20,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: '#bef264',
              fontWeight: 700,
            }}
          >
            <div style={{ width: 10, height: 10, borderRadius: 999, background: '#a3e635' }} />
            Race Trip Plan
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 28, fontWeight: 900, letterSpacing: '0.18em' }}>
            <span style={{ fontSize: 40 }}>🏁</span>
            <span>
              RACE<span style={{ color: '#a3e635' }}>READY</span>
            </span>
          </div>
        </div>

        {/* Middle: headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div
            style={{
              fontSize: 110,
              fontWeight: 900,
              letterSpacing: '-0.04em',
              lineHeight: 1,
            }}
          >
            海外レースを、
          </div>
          <div style={{ fontSize: 110, fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1 }}>
            <span
              style={{
                background: 'linear-gradient(90deg, #67e8f9, #6ee7b7, #bef264)',
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              迷わず
            </span>
            走れ。
          </div>
          <div style={{ fontSize: 28, color: '#a1a1aa', marginTop: 12 }}>
            ビザ・移動・食事・天気・機材輸送・通貨。9セクションを1ページに集約。
          </div>
        </div>

        {/* Bottom: sport icons row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 32,
            fontSize: 22,
            fontWeight: 700,
            color: '#71717a',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
          }}
        >
          <span>🏊 Triathlon</span>
          <span style={{ color: '#3f3f46' }}>|</span>
          <span>🏃 Marathon</span>
          <span style={{ color: '#3f3f46' }}>|</span>
          <span>💪 Hyrox</span>
          <span style={{ color: '#3f3f46' }}>|</span>
          <span>🥾 Ultra</span>
        </div>
      </div>
    ),
    size,
  );
}
