import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

/** App icon (PWA / Android home screen): the checkered flag on the brand's dark tile. */
export default function Icon() {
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
          fontSize: 300,
        }}
      >
        🏁
      </div>
    ),
    size,
  );
}
