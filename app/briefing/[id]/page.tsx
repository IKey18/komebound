import { cache } from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cacheLookupById } from '@/lib/cache';
import BriefingClient from '@/components/BriefingClient';

type Props = { params: Promise<{ id: string }> };

/** Read once per request, for the metadata and the page. */
const lookup = cache(cacheLookupById);

/**
 * A link is for the people it was sent to, so search engines are asked to leave plans out. That
 * is a request, not a lock: what keeps strangers out is that the ID cannot be guessed.
 */
const NOT_LISTED: Metadata = { robots: { index: false, follow: false } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const plan = await lookup(id);
  if (plan.status !== 'found') return { ...NOT_LISTED, title: 'KomeBound — 遠征プラン' };
  const { briefing } = plan;

  const title = `${briefing.raceName} 遠征プラン — KomeBound`;
  const description = `${briefing.raceName}への海外遠征準備。ビザ・フライト・宿泊・機材輸送・食事・通貨情報を日本人アスリート向けに1ページ集約。`;

  return {
    ...NOT_LISTED,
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
  // not-found.tsx still shows the copy this browser keeps, if there is one.
  if ((await lookup(id)).status === 'missing') notFound();
  return <BriefingClient id={id} />;
}
