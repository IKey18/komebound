import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import RaceList, { RaceBrowser } from '@/components/RaceList';
import Icon from '@/components/ui/Icon';
import { button, link } from '@/components/ui/styles';
import { ACTIVE_RACES } from '@/lib/races';

// The default order is "soonest first", so the prerendered list follows the calendar.
export const revalidate = 86400;

export const metadata: Metadata = {
  // Filtered views share one page for search engines.
  alternates: { canonical: '/races' },
  title: '海外レース一覧 — KomeBound',
  description:
    'IRONMAN・World Marathon Majors・HYROX・UTMBなど厳選海外レース。検索して、あなたの次の挑戦を見つけよう。',
};

export default function RacesPage() {
  const total = ACTIVE_RACES.length;
  const countries = new Set(ACTIVE_RACES.map((r) => r.country)).size;

  return (
    <div>
      <section className="mb-6">
        <h1 className="mb-2 text-3xl font-bold leading-tight text-ink sm:text-4xl">大会を探す</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          {countries}の国と地域の{total}大会を、日本からの時差や移動時間といっしょに見比べられます。
        </p>
        <Link href="/compare" className={`${link} inline-flex min-h-[44px] items-center text-sm`}>
          2つの大会を並べて比べる
        </Link>
      </section>

      {/* The whole list is in the HTML; conditions from the URL are applied in the browser. */}
      <Suspense fallback={<RaceBrowser />}>
        <RaceList />
      </Suspense>

      <section className="mt-20 border-t border-line pt-10">
        <h2 className="mb-2 text-xl font-bold text-ink">載っていない大会があれば教えてください</h2>
        <p className="mb-5 text-sm text-muted">
          GitHubで受け付けています（アカウントが必要です）。一覧にない大会でも、遠征プランは作成できます。
        </p>
        <a
          href="https://github.com/IKey18/komebound/issues/new?title=%E5%A4%A7%E4%BC%9A%E3%81%AE%E8%BF%BD%E5%8A%A0%EF%BC%9A"
          target="_blank"
          rel="noopener noreferrer"
          className={button('secondary')}
        >
          大会の追加を提案する
          <Icon name="external" size={16} />
        </a>
      </section>
    </div>
  );
}
