import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KomeBound — 海外レース遠征プラン',
    short_name: 'KomeBound',
    description: '海外レース遠征の準備を1ページに。ビザ・移動・食事・天気・機材輸送・通貨・現地情報。',
    start_url: '/',
    display: 'standalone',
    background_color: '#09090b',
    theme_color: '#09090b',
    lang: 'ja',
    icons: [
      { src: '/icon', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
    ],
  };
}
