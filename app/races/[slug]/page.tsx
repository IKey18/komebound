import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { RACES, defaultDistance, SPORT_ICON } from '@/lib/races';
import { SPORT_LABELS } from '@/lib/types';

const BASE = (() => {
  const url = process.env.NEXT_PUBLIC_APP_URL ?? '';
  return url.startsWith('http://localhost') ? 'https://raceready.app' : (url || 'https://raceready.app');
})();

export async function generateStaticParams() {
  return RACES.map((race) => ({ slug: race.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const race = RACES.find((r) => r.slug === params.slug);
  if (!race) return { title: 'RaceReady' };

  const title = `${race.nameJa || race.name} 遠征ガイド — RaceReady`;
  const description = `${race.name}(${race.city})への海外遠征準備。ビザ・フライト・宿泊・機材輸送・食事・通貨情報を日本人アスリート向けに解説。AIが1ページに集約。`;

  return {
    title,
    description,
    openGraph: {
      title: `${race.name} 日本人向け遠征ガイド | RaceReady`,
      description,
      url: `${BASE}/races/${race.slug}`,
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default function RaceDetailPage({ params }: { params: { slug: string } }) {
  const race = RACES.find((r) => r.slug === params.slug);
  if (!race) notFound();

  const related = RACES.filter(
    (r) => r.slug !== race.slug && (r.country === race.country || r.sport === race.sport),
  ).slice(0, 3);

  const ctaHref = `/?race=${encodeURIComponent(race.name)}&sport=${race.sport}`;
  const distance = race.distance || defaultDistance(race.sport);
  const sportLabel = SPORT_LABELS[race.sport];

  return (
    <div>
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-gray-400 dark:text-zinc-500 mb-8 flex-wrap">
        <Link href="/" className="hover:text-gray-900 dark:hover:text-white transition-colors">Home</Link>
        <span>/</span>
        <Link href="/races" className="hover:text-gray-900 dark:hover:text-white transition-colors">Races</Link>
        <span>/</span>
        <span className="text-gray-700 dark:text-zinc-300 truncate max-w-[200px]">{race.name}</span>
      </nav>

      {/* Hero */}
      <section className="relative -mx-5 px-5 pt-10 pb-16 sm:pt-14 sm:pb-20 mb-12 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-20 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-gray-50 dark:to-zinc-950" />
        <div className="relative max-w-4xl">
          <div className="flex items-center gap-3 mb-5">
            <span className="text-5xl">{race.countryFlag}</span>
            {race.badge && (
              <span className="px-2.5 py-1 rounded bg-green-500/10 dark:bg-lime-400/15 border border-green-500/30 dark:border-lime-400/30 text-green-700 dark:text-lime-300 text-[11px] font-black uppercase tracking-[0.2em]">
                {race.badge}
              </span>
            )}
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tighter text-gray-900 dark:text-white mb-3 leading-[1.05]">
            {race.name}
          </h1>

          {race.nameJa && race.nameJa !== race.name && (
            <p className="text-xl text-gray-500 dark:text-zinc-400 font-bold mb-5">{race.nameJa}</p>
          )}

          <div className="flex flex-wrap items-center gap-2 mb-6">
            {[
              { icon: '📍', text: `${race.city}, ${race.country}` },
              { icon: '🗓', text: race.monthLabel },
              { icon: SPORT_ICON[race.sport], text: sportLabel },
              ...(distance ? [{ icon: '📏', text: distance }] : []),
            ].map((tag) => (
              <span
                key={tag.text}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-gray-100 dark:bg-zinc-900/80 border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200 text-sm"
              >
                <span>{tag.icon}</span>
                {tag.text}
              </span>
            ))}
          </div>

          <p className="text-base text-gray-600 dark:text-zinc-300 leading-relaxed max-w-2xl">
            {race.description}
          </p>
          {race.tagline && (
            <p className="mt-3 text-sm font-bold text-green-600 dark:text-lime-400 uppercase tracking-widest">
              — {race.tagline}
            </p>
          )}
        </div>
      </section>

      {/* Main CTA */}
      <section className="max-w-3xl mx-auto mb-16">
        <div className="relative">
          <div className="absolute -inset-px bg-gradient-to-r from-cyan-400/20 via-emerald-400/15 to-lime-400/20 dark:from-cyan-400/30 dark:via-emerald-400/20 dark:to-lime-400/30 rounded-2xl blur-sm" />
          <div className="relative bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-2xl p-8 text-center">
            <p className="text-[11px] uppercase tracking-[0.25em] text-green-600 dark:text-lime-400 font-bold mb-3">
              AI-Powered Race Trip Plan
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-gray-900 dark:text-white mb-3">
              🇯🇵 日本からの遠征プランを<br className="sm:hidden" />今すぐ作成
            </h2>
            <p className="text-gray-500 dark:text-zinc-400 text-sm mb-8 max-w-lg mx-auto leading-relaxed">
              ビザ・フライト・宿泊・機材輸送・食事・天気・通貨・現地アプリまで。<br />
              日本人アスリート向けに特化した遠征プランを60秒で生成。
            </p>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-8 max-w-sm sm:max-w-none mx-auto">
              {[
                { icon: '🛂', label: 'ビザ' },
                { icon: '✈️', label: 'フライト' },
                { icon: '🚴', label: '機材輸送' },
                { icon: '🏨', label: '宿泊' },
                { icon: '🍝', label: '食事' },
                { icon: '💰', label: '通貨' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col items-center gap-1 p-2 rounded-lg bg-gray-50 dark:bg-zinc-900/60 border border-gray-200 dark:border-zinc-800"
                >
                  <span className="text-lg">{item.icon}</span>
                  <span className="text-[10px] text-gray-400 dark:text-zinc-400 uppercase tracking-widest">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <Link
              href={ctaHref}
              className="group inline-flex items-center gap-3 px-8 py-4 rounded-xl font-black uppercase tracking-[0.18em] text-sm text-zinc-950 bg-gradient-to-r from-cyan-400 via-emerald-400 to-lime-400 hover:from-cyan-300 hover:via-emerald-300 hover:to-lime-300 transition-all shadow-[0_8px_30px_-6px_rgba(163,230,53,0.5)]"
            >
              <span>{race.name} の遠征プランを作成</span>
              <span className="group-hover:translate-x-1 transition-transform">→</span>
            </Link>

            <p className="mt-4 text-[11px] text-gray-400 dark:text-zinc-600 uppercase tracking-widest">
              出発地・パスポートは後でカスタマイズできます
            </p>
          </div>
        </div>
      </section>

      {/* Official site */}
      {race.website && (
        <section className="max-w-3xl mx-auto mb-12">
          <div className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-900/40">
            <span className="text-xl">🔗</span>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] text-gray-400 dark:text-zinc-500 uppercase tracking-widest mb-0.5">公式サイト</p>
              <a
                href={race.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-gray-700 dark:text-zinc-200 hover:text-green-600 dark:hover:text-lime-300 transition-colors break-all"
              >
                {race.website}
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Related races */}
      {related.length > 0 && (
        <section className="max-w-4xl mx-auto">
          <p className="text-[11px] uppercase tracking-[0.25em] text-gray-400 dark:text-zinc-500 font-bold mb-5">
            Related Races
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {related.map((r) => (
              <Link
                key={r.slug}
                href={`/races/${r.slug}`}
                className="group flex items-start gap-3 p-4 rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-green-400/60 dark:hover:border-lime-400/40 hover:bg-gray-50 dark:hover:bg-zinc-900 transition-all shadow-sm dark:shadow-none"
              >
                <span className="text-2xl">{r.countryFlag}</span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-green-600 dark:group-hover:text-lime-300 transition-colors leading-snug">
                    {r.name}
                  </p>
                  <p className="text-[10px] uppercase tracking-widest text-gray-400 dark:text-zinc-500 mt-1">
                    {r.city} · {r.monthLabel}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
