import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ACTIVE_RACES, Race, RACES } from '@/lib/races';
import { BADGE_LABELS } from '@/lib/race-filter';
import { photoUrl, RACE_PHOTOS } from '@/lib/photos';
import { placeLabel } from '@/lib/race-places';
import { SPORT_LABELS } from '@/lib/types';
import { raceTravel, typicalRaceDate } from '@/lib/travel';
import { findTravelRecord } from '@/lib/travel-data/context';
import { entryView, travelRecordOn } from '@/lib/travel-facts';
import { prepKind } from '@/lib/athlete-prep';
import { buildPrepTimeline } from '@/lib/prep-timeline';
import PrepTimeline from '@/components/PrepTimeline';
import SectionHeading from '@/components/SectionHeading';
import Flag from '@/components/Flag';
import RacesLink from '@/components/RacesLink';
import EndedNotice from '@/components/EndedNotice';
import JetLagPlan from '@/components/JetLagPlan';
import { buildJetLagPlan } from '@/lib/jetlag-plan';
import { todayInJapan } from '@/lib/day';
import { raceContext } from '@/lib/race-data/context';
import { raceDanger } from '@/lib/danger';
import { loadRaceRecord } from '@/lib/race-data/load';
import type { RaceRecord } from '@/lib/race-data/schema';
import { raceDetails, raceReference, recordPages, startConditions } from '@/lib/race-facts';
import RaceConditions from '@/components/RaceConditions';
import DangerNotice from '@/components/DangerNotice';
import RaceDetails from '@/components/RaceDetails';
import RaceTravelRules, { RacePracticalInfo, RaceTravelEssentials } from '@/components/RaceTravelRules';
import Icon, { IconName, SECTION_ICONS, SPORT_ICONS } from '@/components/ui/Icon';
import { badge, button, cardLink, link } from '@/components/ui/styles';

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

  if (race.ended) {
    const title = `${race.nameJa || race.name}（開催終了） — KomeBound`;
    const description = `${race.name}は開催を終了しています。${race.ended.note}`;
    return {
      title,
      description,
      openGraph: { title, description, url: `/races/${race.slug}` },
      twitter: { card: 'summary_large_image', title, description },
    };
  }

  const title = `${race.nameJa || race.name} 遠征ガイド — KomeBound`;
  const description = `${race.name}（${race.city}）への海外遠征準備。時差・入国手続き・通貨・電源と、レース日から逆算した準備タイムライン。${raceDanger(race) ? '' : 'ビザ・フライト・宿泊・機材輸送まで1ページの遠征プランも作成できます。'}`;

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

/** First day of the next edition with a date, however sure it is: only used to see which rules hold by then. */
function nextRaceDay({ editions }: RaceRecord, today: string): string | undefined {
  return editions
    .flatMap(({ dates }) => (dates && 'value' in dates && dates.value.start >= today ? [dates.value.start] : []))
    .sort()[0];
}

function relatedRaces(race: Race): Race[] {
  return ACTIVE_RACES.filter((r) => r.slug !== race.slug && (r.country === race.country || r.sport === race.sport))
    .sort((a, b) => Number(b.country === race.country) - Number(a.country === race.country))
    .slice(0, 3);
}

export default async function RaceDetailPage({ params }: Props) {
  const { slug } = await params;
  const race = RACES.find((r) => r.slug === slug);
  if (!race) notFound();

  // Evaluated at a date in the race month, so the time difference reflects that season's DST.
  const travel = raceTravel(race, typicalRaceDate(race));
  const builtOn = todayInJapan(new Date());
  const record = race.ended ? undefined : await loadRaceRecord(race.slug);
  const facts = record && raceContext(record, builtOn);
  const conditions = startConditions(facts, builtOn);
  // The page is written for a runner from Japan; a plan has the rules for the passport asked for.
  const rules = race.ended
    ? undefined
    : await findTravelRecord({ country: race.country, raceId: race.slug }, { passport: '日本', departureCountry: '日本' }, builtOn);
  const raceDay = record && nextRaceDay(record, builtOn);
  const entry = rules && entryView(travelRecordOn(rules, builtOn, raceDay));
  const timeline = buildPrepTimeline({
    kind: prepKind(race.sport, race.discipline),
    jetLag: travel.jetLag,
    arrivalDays: travel.arrivalDays,
    entrySummary: entry?.action,
  });
  const jetLagPlan = buildJetLagPlan(travel.jetLag, travel.arrivalDays);

  const related = relatedRaces(race);
  const danger = race.ended ? undefined : raceDanger(race);
  const ctaHref = `/?race=${encodeURIComponent(race.name)}&sport=${race.sport}`;
  const photo = RACE_PHOTOS[race.slug];
  const sportLabel = SPORT_LABELS[race.sport];

  return (
    <div>
      <nav aria-label="パンくずリスト" className="flex items-center gap-2 text-sm text-muted mb-8 flex-wrap">
        <Link href="/" className="-my-3 inline-flex min-h-[44px] items-center hover:text-ink hover:underline underline-offset-4">ホーム</Link>
        <span aria-hidden>/</span>
        <RacesLink className="-my-3 inline-flex min-h-[44px] items-center hover:text-ink hover:underline underline-offset-4">大会一覧</RacesLink>
        <span aria-hidden>/</span>
        <span className="text-ink truncate max-w-[200px]">{race.name}</span>
      </nav>

      {/* Hero */}
      <section className="mb-14">
        <div className={photo ? 'grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-12' : ''}>
          <div className="max-w-3xl">
            {race.badge && <p className={`${badge()} mb-4`}>{BADGE_LABELS[race.badge] ?? race.badge}</p>}

            <h1 className="mb-3 font-display text-5xl font-bold leading-none text-ink sm:text-7xl">
              {race.name}
            </h1>
            {race.nameJa && race.nameJa !== race.name && (
              <p className="mb-5 text-lg font-bold text-muted">{race.nameJa}</p>
            )}

            <ul className="mb-6 flex flex-wrap gap-x-5 gap-y-2">
              {([
                { icon: 'pin', text: placeLabel(race) },
                { icon: 'calendar', text: race.ended ? '開催終了' : `${race.month}月開催` },
                { icon: SPORT_ICONS[race.sport], text: sportLabel },
                ...(race.distance ? [{ icon: 'ruler', text: race.distance }] : []),
              ] as { icon: IconName; text: string }[]).map((tag) => (
                <li key={tag.text} className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Icon name={tag.icon} />
                  {tag.text}
                </li>
              ))}
            </ul>

            {race.description && <p className="text-base text-ink leading-relaxed max-w-2xl">{race.description}</p>}

            {race.ended ? (
              <EndedNotice ended={race.ended} />
            ) : (
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
                {danger ? (
                  <DangerNotice danger={danger} className="w-full" />
                ) : (
                  <Link href={ctaHref} className={button('primary', 'lg')}>
                    この大会の遠征プランを作る
                    <Icon name="arrowRight" size={20} />
                  </Link>
                )}
                <a
                  href={race.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${link} inline-flex min-h-[44px] items-center gap-1.5 text-sm`}
                >
                  公式サイト
                  <Icon name="external" size={16} />
                </a>
              </div>
            )}
          </div>

          {photo && (
            <figure>
              <div className="relative aspect-[3/2] overflow-hidden rounded-lg bg-sunken">
                <Image
                  src={photoUrl(photo, 1200)}
                  alt={photo.place}
                  fill
                  priority
                  sizes="(min-width: 1024px) 416px, 100vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-2 text-xs text-muted">開催地の風景（撮影：{photo.author}）</figcaption>
            </figure>
          )}
        </div>
      </section>

      <div className="space-y-16">
        {/* An ended race has no trip to prepare for: only the notice above and other races. */}
        {!race.ended && (
          <>
            {facts && (
              <section aria-labelledby="details-heading">
                <SectionHeading
                  id="details-heading"
                  title={facts.edition ? `大会の情報（${facts.edition.year}年）` : '大会の情報'}
                  description="調べた日と出典を一緒に表示しています。申し込む前に、公式サイトで最新の内容を確かめてください。"
                />
                <RaceDetails groups={raceDetails(facts)} reference={raceReference(facts)} pages={recordPages(facts)} builtOn={builtOn} />
              </section>
            )}

            {conditions.length > 0 && (
              <section aria-labelledby="conditions-heading">
                <SectionHeading
                  id="conditions-heading"
                  title="大会の参加条件"
                  description={
                    conditions.some((item) => item.trust !== 'unknown')
                      ? '大会の公式ページで確認した内容を、確認した日と一緒に表示しています。確認から日が経ったものは「要再確認」になります。'
                      : undefined
                  }
                />
                <div className="max-w-3xl">
                  <RaceConditions items={conditions} builtOn={builtOn} officialUrl={race.website} />
                </div>
              </section>
            )}

            <section aria-labelledby="travel-heading">
              <SectionHeading
                id="travel-heading"
                title="渡航の基本"
                description={`日本から${race.month}月に行く場合の目安。時差はその時期の夏時間を反映しています。`}
              />
              <RaceTravelEssentials travel={travel} record={rules} builtOn={builtOn} raceDay={raceDay} />
            </section>

            {rules?.practical && (
              <section aria-labelledby="practical-heading">
                <SectionHeading id="practical-heading" title="現地での移動・支払い・通信" />
                <RacePracticalInfo record={rules} builtOn={builtOn} />
              </section>
            )}

            {rules && !rules.ownCountry && (
              <section aria-labelledby="rules-heading">
                <SectionHeading
                  id="rules-heading"
                  title="入国と持ち込み"
                  description="日本の普通旅券で、日本から行く場合。確認した日と出典を一緒に表示しています。"
                />
                <div className="max-w-4xl">
                  <RaceTravelRules record={rules} builtOn={builtOn} raceDay={raceDay} />
                </div>
              </section>
            )}

            {/* No steps towards a trip the ministry advises against. */}
            {!danger && (
              <>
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
                ウェブを検索して、約60秒で1ページにまとめます。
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
              </>
            )}
          </>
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
