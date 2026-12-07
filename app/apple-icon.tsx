import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** iOS home-screen icon. iOS rounds the corners itself, so the tile is square. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#09090b',
          backgroundImage: 'radial-gradient(circle at 30% 20%, rgba(163, 230, 53, 0.35), transparent 65%)',
          fontSize: 104,
        }}
      >
        🏁
      </div>
    ),
    size,
  );
}
