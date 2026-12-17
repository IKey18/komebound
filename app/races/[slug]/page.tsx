import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { RACES } from '@/lib/races';
import { BADGE_LABELS, distanceLabel } from '@/lib/race-filter';
import { placeLabel } from '@/lib/race-places';
import { SPORT_LABELS } from '@/lib/types';
import { raceTravel, typicalRaceDate } from '@/lib/travel';
import { buildPrepTimeline } from '@/lib/prep-timeline';
import TravelEssentials from '@/components/TravelEssentials';
import PrepTimeline from '@/components/PrepTimeline';
import SectionHeading from '@/components/SectionHeading';
import Flag from '@/components/Flag';
import RacesLink from '@/components/RacesLink';
import JetLagPlan from '@/components/JetLagPlan';
import { buildJetLagPlan } from '@/lib/jetlag-plan';
import Icon, { IconName, SECTION_ICONS, SPORT_ICONS } from '@/components/ui/Icon';
import { badge, button, card, cardLink, link } from '@/components/ui/styles';

const CTA_ITEMS = [
  { key: 'visa', label: 'ビザ' },
  { key: 'flight', label: 'フライト' },
  { key: 'equipment', label: '機材輸送' },
  { key: 'accommodation', label: '宿泊' },
  { key: 'food', label: '食事' },
  { key: 'currency', label: '通貨' },
] as const;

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
  const distance = distanceLabel(race);
  const sportLabel = SPORT_LABELS[race.sport];

  return (
    <div>
      <nav aria-label="パンくずリスト" className="flex items-center gap-2 text-sm text-muted mb-8 flex-wrap">
        <Link href="/" className="hover:text-ink hover:underline underline-offset-4">ホーム</Link>
        <span aria-hidden>/</span>
        <RacesLink className="hover:text-ink hover:underline underline-offset-4">大会一覧</RacesLink>
        <span aria-hidden>/</span>
        <span className="text-ink truncate max-w-[200px]">{race.name}</span>
      </nav>

      {/* Hero */}
      <section className="mb-14">
        <div className="grid lg:grid-cols-[1fr_320px] gap-10 items-end">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3 mb-5">
              <Flag country={race.country} size={36} className="rounded-sm" />
              {race.badge && (
                <span className={badge()}>
                  {BADGE_LABELS[race.badge] ?? race.badge}
                </span>
              )}
            </div>

            <h1 className="mb-3 font-display text-5xl font-bold leading-none text-ink sm:text-7xl">
              {race.name}
            </h1>
            {race.nameJa && race.nameJa !== race.name && (
              <p className="mb-5 text-lg font-bold text-muted">{race.nameJa}</p>
            )}

            <ul className="mb-6 flex flex-wrap gap-x-5 gap-y-2">
              {([
                { icon: 'pin', text: placeLabel(race) },
                { icon: 'calendar', text: `${race.month}月開催` },
                { icon: SPORT_ICONS[race.sport], text: sportLabel },
                ...(distance ? [{ icon: 'ruler', text: distance }] : []),
              ] as { icon: IconName; text: string }[]).map((tag) => (
                <li key={tag.text} className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Icon name={tag.icon} />
                  {tag.text}
                </li>
              ))}
            </ul>

            <p className="text-base text-ink leading-relaxed max-w-2xl">{race.description}</p>
            {race.tagline && (
              <p className="mt-3 text-sm font-bold text-muted">{race.tagline}</p>
            )}
          </div>

          {/* At a glance */}
          <aside className={`${card} p-5`}>
            <h2 className="mb-4 text-base font-bold text-ink">遠征の目安</h2>
            <dl className="space-y-3 text-sm">
              {travel.jetLag && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">時差</dt>
                  <dd className="font-bold text-ink text-right">
                    {travel.jetLag.offsetHours === 0
                      ? 'なし'
                      : `${travel.jetLag.offsetHours > 0 ? '+' : '−'}${Math.abs(travel.jetLag.offsetHours)}時間`}
                  </dd>
                </div>
              )}
              {travel.flightHours !== undefined && race.country !== 'Japan' && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">直行便換算</dt>
                  <dd className="font-bold text-ink">約{travel.flightHours}時間</dd>
                </div>
              )}
              {travel.country && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">通貨</dt>
                  <dd className="font-bold text-ink">{travel.country.currency.code}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-muted">現地入り</dt>
                <dd className="font-bold text-ink">{travel.arrivalDays}日前</dd>
              </div>
            </dl>
            <Link
              href={ctaHref}
              className={`${button('primary')} mt-5 w-full`}
            >
              遠征プランを作る
              <Icon name="arrowRight" />
            </Link>
          </aside>
        </div>
      </section>

      <div className="space-y-16">
        <section aria-labelledby="travel-heading">
          <SectionHeading
            id="travel-heading"
            title="渡航の基本"
            description={`日本から${race.month}月に行く場合の目安。時差はその時期の夏時間を反映しています。`}
          />
          <TravelEssentials travel={travel} whenLabel={`${race.month}月の開催時期`} />
        </section>

        <section aria-labelledby="timeline-heading">
          <SectionHeading
            id="timeline-heading"
            title="レース日から逆算した準備"
            description="遠征プランを作成すると、大会日をもとに実際の日付つきで表示されます。"
          />
          {jetLagPlan ? (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 items-start">
              <PrepTimeline items={timeline} arrivalDays={travel.arrivalDays} />
              <div className="lg:sticky lg:top-24">
                <JetLagPlan plan={jetLagPlan} arrivalDays={travel.arrivalDays} />
              </div>
            </div>
          ) : (
            <div className="max-w-3xl">
              <PrepTimeline items={timeline} arrivalDays={travel.arrivalDays} />
            </div>
          )}
        </section>

        {/* Main CTA */}
        <section className="on-dark rounded-lg bg-forest px-5 py-10 text-white sm:px-10">
          <h2 className="mb-3 text-2xl font-bold leading-snug sm:text-3xl">日本からの遠征プランを作成</h2>
          <p className="mb-6 max-w-xl text-sm leading-relaxed">
            最新の情報を検索して、約60秒で1ページにまとめます。
          </p>
          <ul className="mb-8 flex flex-wrap gap-x-6 gap-y-3">
            {CTA_ITEMS.map((item) => (
              <li key={item.key} className="flex items-center gap-2 text-sm font-bold">
                <Icon name={SECTION_ICONS[item.key]} />
                {item.label}
              </li>
            ))}
          </ul>
          <Link href={ctaHref} className={button('primary', 'lg')}>
            この大会の遠征プランを作る
            <Icon name="arrowRight" size={20} />
          </Link>
          <p className="mt-4 text-sm text-muted-on-dark">出発地とパスポートは次の画面で選べます。</p>
        </section>

        {race.website && (
          <section aria-labelledby="official-heading">
            <SectionHeading id="official-heading" title="公式サイト" />
            <a href={race.website} target="_blank" rel="noopener noreferrer" className={`${link} inline-flex items-center gap-2 break-all text-sm`}>
              {race.website}
              <Icon name="external" size={16} />
            </a>
          </section>
        )}

        {related.length > 0 && (
          <section aria-labelledby="related-heading">
            <SectionHeading id="related-heading" title="近い条件の大会" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/races/${r.slug}`}
                  className={`${cardLink} flex items-start gap-3 p-4`}
                >
                  <Flag country={r.country} size={18} className="mt-0.5" />
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold leading-tight text-ink">
                      {r.name}
                    </p>
                    <p className="text-xs text-muted mt-1">
                      {placeLabel(r)} / {r.month}月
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
