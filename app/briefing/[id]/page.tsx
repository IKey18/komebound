import { Metadata } from 'next';
import { cacheGetById } from '@/lib/cache';
import BriefingClient from '@/components/BriefingClient';

const BASE = (() => {
  const url = process.env.NEXT_PUBLIC_APP_URL ?? '';
  return url.startsWith('http://localhost') ? 'https://komebound.vercel.app' : (url || 'https://komebound.vercel.app');
})();

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const briefing = await cacheGetById(params.id);
  if (!briefing) return { title: 'KomeBound — 遠征プラン' };

  const title = `${briefing.raceName} 遠征プラン — KomeBound`;
  const description = `${briefing.raceName}への海外遠征準備。ビザ・フライト・宿泊・機材輸送・食事・通貨情報を日本人アスリート向けに1ページ集約。`;

  return {
    title,
    description,
    openGraph: {
      title: `${briefing.raceName} — KomeBound 遠征ブリーフィング`,
      description,
      type: 'article',
      url: `${BASE}/briefing/${params.id}`,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${briefing.raceName} — KomeBound`,
      description,
    },
  };
}

export default function BriefingPage({ params }: { params: { id: string } }) {
  return <BriefingClient id={params.id} />;
}
