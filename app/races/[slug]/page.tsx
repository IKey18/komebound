import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { RACES, defaultDistance, SPORT_ICON } from '@/lib/races';
import { SPORT_LABELS } from '@/lib/types';
import { raceTravel, typicalRaceDate } from '@/lib/travel';
import { buildPrepTimeline } from '@/lib/prep-timeline';
import TravelEssentials from '@/components/TravelEssentials';
import PrepTimeline from '@/components/PrepTimeline';
import SectionHeading from '@/components/SectionHeading';
import Flag from '@/components/Flag';
import JetLagPlan from '@/components/JetLagPlan';
import { buildJetLagPlan } from '@/lib/jetlag-plan';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return RACES.map((race) => ({ slug: race.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const race = RACES.find((r) => r.slug === slug);
  if (!race) return { title: 'KomeBound' };

  const title = `${race.nameJa || race.name} 遠征ガイド — KomeBound`;
  const description = `${race.name}（${race.city}）への海外遠征準備。時差・入国手続き・通貨・電源と、レース日から逆算した準備タイムライン。ビザ・フライト・宿泊・機材輸送まで1ページの遠征プランも作成できます。`;

  return {
    title,
    description,
    openGraph: {
      title: `${race.name} 日本人向け遠征ガイド | KomeBound`,
      description,
      url: `/races/${race.slug}`,
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function RaceDetailPage({ params }: Props) {
  const { slug } = await params;
  const race = RACES.find((r) => r.slug === slug);
  if (!race) notFound();

  // Evaluated at a date in the race month, so the time difference reflects that season's DST.
  const travel = raceTravel(race, typicalRaceDate(race));
  const timeline = buildPrepTimeline({
    sport: race.sport,
    jetLag: travel.jetLag,
    arrivalDays: travel.arrivalDays,
    entrySummary: travel.country?.entry.action,
  });
  const jetLagPlan = buildJetLagPlan(travel.jetLag, travel.arrivalDays);

  const related = RACES.filter(
    (r) => r.slug !== race.slug && (r.country === race.country || r.sport === race.sport),
  )
    .sort((a, b) => Number(b.country === race.country) - Number(a.country === race.country))
    .slice(0, 3);

  const ctaHref = `/?race=${encodeURIComponent(race.name)}&sport=${race.sport}`;
  const distance = race.distance || defaultDistance(race.sport);
  const sportLabel = SPORT_LABELS[race.sport];

  return (
    <div>
      <nav aria-label="パンくずリスト" className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-zinc-400 mb-8 flex-wrap">
        <Link href="/" className="hover:text-white transition-colors">Home</Link>
        <span aria-hidden>/</span>
        <Link href="/races" className="hover:text-white transition-colors">Races</Link>
        <span aria-hidden>/</span>
        <span className="text-zinc-300 truncate max-w-[200px]">{race.name}</span>
      </nav>

      {/* Hero */}
      <section className="relative -mx-5 px-5 pt-6 pb-12 sm:pt-10 sm:pb-14 mb-6 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-20 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-zinc-950" />
        <div className="relative grid lg:grid-cols-[1fr_320px] gap-10 items-end">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-5">
              <Flag country={race.country} size={36} className="rounded" />
              {race.badge && (
                <span className="px-2.5 py-1 rounded bg-lime-400/15 border border-lime-400/30 text-lime-300 text-[11px] font-black uppercase tracking-[0.2em]">
                  {race.badge}
                </span>
              )}
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tighter text-white mb-3 leading-[1.05]">
              {race.name}
            </h1>
            {race.nameJa && race.nameJa !== race.name && (
              <p className="text-xl text-zinc-400 font-bold mb-5">{race.nameJa}</p>
            )}

            <div className="flex flex-wrap items-center gap-2 mb-6">
              {[
                { icon: '📍', text: `${race.city}, ${travel.country?.nameJa ?? race.country}` },
                { icon: '🗓', text: `${race.month}月開催` },
                { icon: SPORT_ICON[race.sport], text: sportLabel },
                ...(distance ? [{ icon: '📏', text: distance }] : []),
              ].map((tag) => (
                <span
                  key={tag.text}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-900/80 border border-zinc-700 text-zinc-200 text-sm"
                >
                  <span aria-hidden>{tag.icon}</span>
                  {tag.text}
                </span>
              ))}
            </div>

            <p className="text-base text-zinc-300 leading-relaxed max-w-2xl">{race.description}</p>
            {race.tagline && (
              <p className="mt-3 text-sm font-bold text-lime-400 uppercase tracking-widest">— {race.tagline}</p>
            )}
          </div>

          {/* At a glance */}
          <aside className="rounded-2xl border border-zinc-800 bg-zinc-950/80 backdrop-blur p-5">
            <p className="text-[10px] uppercase tracking-[0.22em] text-zinc-400 font-bold mb-4">At a glance</p>
            <dl className="space-y-3 text-sm">
              {travel.jetLag && (
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-400">時差</dt>
                  <dd className="font-bold text-white text-right">
                    {travel.jetLag.offsetHours === 0
                      ? 'なし'
                      : `${travel.jetLag.offsetHours > 0 ? '+' : '−'}${Math.abs(travel.jetLag.offsetHours)}時間`}
                  </dd>
                </div>
              )}
              {travel.flightHours !== undefined && race.country !== 'Japan' && (
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-400">直行便換算</dt>
                  <dd className="font-bold text-white">約{travel.flightHours}時間</dd>
                </div>
              )}
              {travel.country && (
                <div className="flex justify-between gap-4">
                  <dt className="text-zinc-400">通貨</dt>
                  <dd className="font-bold text-white">{travel.country.currency.code}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-400">現地入り</dt>
                <dd className="font-bold text-white">{travel.arrivalDays}日前</dd>
              </div>
            </dl>
            <Link
              href={ctaHref}
              className="mt-5 flex items-center justify-center gap-2 w-full px-4 py-3 rounded-lg bg-lime-400 hover:bg-lime-300 text-zinc-950 text-xs font-black uppercase tracking-[0.18em] transition-colors"
            >
              遠征プランを作る →
            </Link>
          </aside>
        </div>
      </section>

      <div className="space-y-16">
        <section aria-labelledby="travel-heading">
          <SectionHeading
            id="travel-heading"
            eyebrow="Travel Essentials"
            title="渡航の基本"
            description={`日本から${race.month}月に行く場合の目安。時差はその時期の夏時間を反映しています。`}
          />
          <TravelEssentials travel={travel} whenLabel={`${race.month}月の開催時期`} />
        </section>

        <section aria-labelledby="timeline-heading">
          <SectionHeading
            id="timeline-heading"
            eyebrow="Prep Timeline"
            title="レース日から逆算した準備"
            description="遠征プランを作成すると、大会日をもとに実際の日付つきで表示されます。"
          />
          {jetLagPlan ? (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 items-start">
              <PrepTimeline items={timeline} />
              <div className="lg:sticky lg:top-24">
                <JetLagPlan plan={jetLagPlan} arrivalDays={travel.arrivalDays} />
              </div>
            </div>
          ) : (
            <div className="max-w-3xl">
              <PrepTimeline items={timeline} />
            </div>
          )}
        </section>

        {/* Main CTA */}
        <section className="max-w-3xl mx-auto">
          <div className="relative">
            <div className="absolute -inset-px bg-gradient-to-r from-cyan-400/30 via-emerald-400/20 to-lime-400/30 rounded-2xl blur-sm" />
            <div className="relative bg-zinc-950 border border-zinc-800 rounded-2xl p-8 text-center">
              <p className="text-[11px] uppercase tracking-[0.25em] text-lime-400 font-bold mb-3">
                Personalized Race Trip Plan
              </p>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white mb-3">
                日本からの遠征プランを<br className="sm:hidden" />今すぐ作成
              </h2>
              <p className="text-zinc-400 text-sm mb-8 max-w-lg mx-auto leading-relaxed">
                ビザ・フライト・宿泊・機材輸送・食事・天気・通貨・現地アプリまで。
                <br />
                最新の情報を検索して、約60秒で1ページにまとめます。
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
                    className="flex flex-col items-center gap-1 p-2 rounded-lg bg-zinc-900/60 border border-zinc-800"
                  >
                    <span className="text-lg" aria-hidden>{item.icon}</span>
                    <span className="text-[10px] text-zinc-400 uppercase tracking-widest">{item.label}</span>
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

              <p className="mt-4 text-[11px] text-zinc-400 uppercase tracking-widest">
                出発地・パスポートは後でカスタマイズできます
              </p>
            </div>
          </div>
        </section>

        {race.website && (
          <section className="max-w-3xl mx-auto">
            <div className="flex items-center gap-3 p-4 rounded-xl border border-zinc-800 bg-zinc-900/40">
              <span className="text-xl" aria-hidden>🔗</span>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-zinc-400 uppercase tracking-widest mb-0.5">公式サイト</p>
                <a
                  href={race.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-zinc-200 hover:text-lime-300 transition-colors break-all"
                >
                  {race.website}
                </a>
              </div>
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className="max-w-4xl mx-auto">
            <p className="text-[11px] uppercase tracking-[0.25em] text-zinc-400 font-bold mb-5">Related Races</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/races/${r.slug}`}
                  className="group flex items-start gap-3 p-4 rounded-xl border border-zinc-800 bg-zinc-900/40 hover:border-lime-400/40 hover:bg-zinc-900 transition-all"
                >
                  <Flag country={r.country} size={18} className="mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white group-hover:text-lime-300 transition-colors leading-snug">
                      {r.name}
                    </p>
                    <p className="text-[10px] uppercase tracking-widest text-zinc-400 mt-1">
                      {r.city} · {r.monthLabel}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
