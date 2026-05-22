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
            'radial-gradient(ellipse at top left, rgba(163, 230, 53, 0.18), transparent 60%), radial-gradient(ellipse at bottom right, rgba(34, 211, 238, 0.12), transparent 60%)',
          color: '#fafafa',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top: badge + brand */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              padding: '10px 22px',
              borderRadius: 999,
              border: '1px solid rgba(163, 230, 53, 0.5)',
              background: 'rgba(163, 230, 53, 0.08)',
              fontSize: 22,
              letterSpacing: '0.2em',
              color: '#bef264',
              fontWeight: 700,
            }}
          >
            <div style={{ width: 12, height: 12, borderRadius: 999, background: '#a3e635' }} />
            RACE TRIP PLAN
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              fontSize: 36,
              fontWeight: 900,
              letterSpacing: '0.2em',
            }}
          >
            <span>RACE</span>
            <span style={{ color: '#a3e635' }}>READY</span>
          </div>
        </div>

        {/* Middle: headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div
            style={{
              fontSize: 112,
              fontWeight: 900,
              letterSpacing: '-0.04em',
              lineHeight: 1,
            }}
          >
            海外レースを、
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 112,
              fontWeight: 900,
              letterSpacing: '-0.04em',
              lineHeight: 1,
            }}
          >
            <span
              style={{
                background: 'linear-gradient(90deg, #67e8f9, #6ee7b7, #bef264)',
                backgroundClip: 'text',
                color: 'transparent',
              }}
            >
              迷わず
            </span>
            <span>走れ。</span>
          </div>
          <div style={{ fontSize: 30, color: '#a1a1aa', marginTop: 16 }}>
            ビザ・移動・食事・天気・機材輸送・通貨。9セクションを1ページに集約。
          </div>
        </div>

        {/* Bottom: sport tags */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 28,
            fontSize: 24,
            fontWeight: 800,
            color: '#71717a',
            letterSpacing: '0.22em',
          }}
        >
          <span>TRIATHLON</span>
          <span style={{ color: '#3f3f46' }}>/</span>
          <span>MARATHON</span>
          <span style={{ color: '#3f3f46' }}>/</span>
          <span>HYROX</span>
          <span style={{ color: '#3f3f46' }}>/</span>
          <span>ULTRA</span>
        </div>
      </div>
    ),
    size,
  );
}
