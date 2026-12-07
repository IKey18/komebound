import { Metadata } from 'next';
import { cacheGetById } from '@/lib/cache';
import BriefingClient from '@/components/BriefingClient';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const briefing = await cacheGetById(id);
  if (!briefing) return { title: 'KomeBound — 遠征プラン' };

  const title = `${briefing.raceName} 遠征プラン — KomeBound`;
  const description = `${briefing.raceName}への海外遠征準備。ビザ・フライト・宿泊・機材輸送・食事・通貨情報を日本人アスリート向けに1ページ集約。`;

  return {
    title,
    description,
    openGraph: {
      title: `${briefing.raceName} — KomeBound 遠征プラン`,
      description,
      type: 'article',
      url: `/briefing/${id}`,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${briefing.raceName} — KomeBound`,
      description,
    },
  };
}

export default async function BriefingPage({ params }: Props) {
  const { id } = await params;
  return <BriefingClient id={id} />;
}
