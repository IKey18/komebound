import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import InputForm from '@/components/InputForm';
import RaceFeature from '@/components/RaceFeature';
import RecentPlans from '@/components/RecentPlans';
import Flag from '@/components/Flag';
import SectionHeading from '@/components/SectionHeading';
import Icon, { SECTION_ICONS } from '@/components/ui/Icon';
import { cardLink, link } from '@/components/ui/styles';
import { HERO_PHOTO, photoUrl, STORY_PHOTO } from '@/lib/photos';
import { ACTIVE_RACES } from '@/lib/races';
import { SAMPLE_BRIEFING } from '@/lib/sample';
import type { SectionKey } from '@/lib/types';
import { plainTitle, previewLine } from '@/lib/text';
import { upcomingWithPhotos } from '@/lib/upcoming';

// "Upcoming races" depends on today's month.
export const revalidate = 86400;

const STEPS = [
  {
    title: '大会を選ぶ',
    desc: `${ACTIVE_RACES.length}大会の一覧から選ぶか、大会名や開催地を自由に入力します。`,
  },
  {
    title: '遠征を計画する',
    desc: 'ビザ、移動、宿、食事、気候、機材輸送など9項目をウェブで調べ、1ページにまとめます。参照元が見つかった項目には、リンクを付けます。',
  },
  {
    title: '準備を進める',
    desc: '種目別のチェックリストで持ち物を確認できます。一覧の大会なら、時差の目安と、大会日から逆算した準備の日程も付きます。URLでの共有やPDF保存もできます。',
  },
];

const FAQ = [
  {
    q: '料金はかかりますか？',
    a: '無料です。会員登録も必要ありません。',
  },
  {
    q: '情報はどこから来ていますか？正確ですか？',
    a: '新しくプランを作るときにウェブを検索し、見つかったページをもとにまとめています。参照元が見つからなかった項目や、確認できなかった内容は「未確認」と表示します。一覧にある大会の時差や入国条件は、検索結果ではなく、あらかじめ用意したデータから表示します。内容は参考情報です。開催日、ビザ・入国条件、持ち込み制限などの重要事項は、必ず公式サイトで確認してください。',
  },
  {
    q: '一覧にない大会でも使えますか？',
    a: '使えます。大会名や開催地を自由に入力してください。レース一覧に載っている大会では、時差・入国条件・準備タイムラインなどの渡航情報も合わせて表示されます。',
  },
  {
    q: '作ったプランは保存・共有できますか？',
    a: 'URLをそのまま共有できるほか、PDF保存、レース日のカレンダー登録ができます。チェックリストの進み具合はお使いのブラウザに保存されます。',
  },
  {
    q: '入力した内容は保存されますか？',
    a: 'サーバーに保存されるのは、入力した大会名・出発地・国籍・種目と、作成したプランです。同じ条件のプランは最長30日間、ほかの方が作るときにも再利用します。出発予定日は日程の計算だけに使い、サーバーには保存しません。お使いのブラウザにだけ残ります。プランのURLは推測できない文字列ですが、URLを知っている人はだれでも開けます。大会名などの入力欄に、氏名や連絡先は書かないでください。プランは作成から30日で自動的に消えます。連続作成の制限のためにIPアドレスを短時間だけ数えますが、プランとは結び付けません。',
  },
];

const SAMPLE_KEYS: SectionKey[] = ['equipment', 'weather', 'accommodation', 'currency'];

const container = 'mx-auto max-w-6xl px-5';

export default function Home() {
  const upcoming = upcomingWithPhotos(new Date(), 6);
  const sampleRows = SAMPLE_KEYS.map((key) => {
    const section = SAMPLE_BRIEFING.sections[key];
    return { key, title: section.title, line: previewLine(section.content) };
  });

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  return (
    // data-wide lifts the page width limit set on <main>, so the photos can reach the edges.
    <div data-wide>
      {/* Hero: text beside the photo, never on top of it, so it stays readable at any crop. */}
      <section className="lg:relative">
        <div className={`${container} lg:flex lg:h-[430px] lg:items-center`}>
          <div className="pb-6 pt-8 sm:pt-12 lg:w-[44%] lg:pb-5 lg:pt-0">
            <h1 className="text-[2.4rem] font-bold leading-[1.15] min-[360px]:text-[2.75rem] text-ink sm:text-6xl lg:text-[4.25rem]">
              世界を、
              <br />
              <span className="whitespace-nowrap">走りに行こう。</span>
            </h1>
            <p className="mt-4 text-lg font-bold text-ink sm:text-xl">海外レースの遠征準備を、ひとつに。</p>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted sm:text-base">
              ビザ、移動、宿、食事、天気、機材輸送。大会名を入れると、必要な情報を1ページにまとめます。
            </p>
            <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <span className="inline-flex items-center gap-1.5 font-bold text-ink">
                <Icon name="check" size={16} />
                無料・登録不要
              </span>
              <Link href="/sample" className={`${link} inline-flex min-h-[44px] items-center`}>
                サンプルを見る
              </Link>
            </p>
          </div>
        </div>
        <div className="relative h-56 bg-sunken sm:h-96 lg:absolute lg:inset-y-0 lg:left-1/2 lg:right-0 lg:h-auto">
          <Image
            src={photoUrl(HERO_PHOTO, 2000)}
            alt={HERO_PHOTO.place}
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-[70%_100%]"
          />
        </div>
      </section>

      {/* Form */}
      <section className={`${container} relative -mt-5`} aria-labelledby="form-heading">
        <div className="rounded-lg border border-line bg-surface p-5 sm:p-6">
          <h2 id="form-heading" className="sr-only">
            遠征条件を入力
          </h2>
          <Suspense fallback={<div className="h-[640px] sm:h-[380px] lg:h-[230px]" />}>
            <InputForm />
          </Suspense>
        </div>
      </section>

      <div className={container}>
        <RecentPlans />

        {/* Races */}
        <section className="mt-16 sm:mt-24" aria-labelledby="upcoming-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <SectionHeading id="upcoming-heading" title="次の挑戦を探す" />
            <Link href="/races" className={`${link} mb-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm`}>
              全{ACTIVE_RACES.length}大会を見る
              <Icon name="arrowRight" size={16} />
            </Link>
          </div>
          <ul className="grid gap-x-5 gap-y-4 sm:grid-cols-2 sm:gap-y-8 lg:grid-cols-3">
            {upcoming.map(({ race, photo }, i) => (
              <li key={race.slug} className={i === 0 ? 'sm:col-span-2 lg:row-span-2' : ''}>
                <RaceFeature race={race} photo={photo} lead={i === 0} />
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-muted">
            写真は開催地の風景です。開催月は例年のもので、日程は大会の公式サイトでご確認ください。
          </p>
        </section>

        {/* How it works */}
        <section className="mt-16 sm:mt-24" aria-labelledby="how-heading">
          <SectionHeading id="how-heading" title="大会選びから、出発の日まで" />
          <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
            <ol>
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex gap-5 border-t border-line py-6 first:border-t-0 first:pt-2">
                  <span className="w-8 shrink-0 font-display text-5xl font-bold leading-none text-ink" aria-hidden>
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-ink">{step.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted sm:text-base">{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>

            <Link href="/sample" className={`${cardLink} block overflow-hidden`}>
              <div className="flex items-center gap-3 border-b border-line px-5 py-4">
                <Flag country="Vietnam" size={16} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted">実際のプラン（東京発）</p>
                  <p className="font-display text-xl font-bold leading-tight text-ink sm:text-2xl">
                    {SAMPLE_BRIEFING.raceName}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-bold text-moss underline underline-offset-4">全文を読む</span>
              </div>
              <ul className="divide-y divide-line">
                {sampleRows.map((row) => (
                  <li key={row.key} className="px-5 py-3.5">
                    <p className="mb-1 flex items-center gap-2 text-sm font-bold text-ink">
                      <Icon name={SECTION_ICONS[row.key]} size={16} />
                      {plainTitle(row.title)}
                    </p>
                    <p className="line-clamp-2 text-sm leading-relaxed text-muted">{row.line}</p>
                  </li>
                ))}
              </ul>
              <p className="border-t border-line px-5 py-3 text-sm text-muted">
                ほか ビザ・フライト・食事・注意事項・現地アプリ
              </p>
            </Link>
          </div>
        </section>
      </div>

      {/* Why it exists */}
      <section className="on-dark mt-16 bg-forest text-white sm:mt-24 lg:grid lg:grid-cols-2" aria-labelledby="story-heading">
        <div className="relative h-64 sm:h-96 lg:h-[460px]">
          <Image
            src={photoUrl(STORY_PHOTO, 1800)}
            alt={STORY_PHOTO.place}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-[80%_70%]"
          />
        </div>
        <div className="flex items-center px-5 py-12 sm:py-16 lg:px-16">
          <div className="mx-auto w-full max-w-6xl lg:mx-0 lg:max-w-md">
            <h2 id="story-heading" className="text-2xl font-bold leading-snug sm:text-3xl">
              競技者が、自分の遠征で
              <br />
              困ったことから作りました。
            </h2>
            <p className="mt-5 text-sm leading-relaxed sm:text-base">
              ビザの要否、バイクを預ける追加料金、レース前日に食べる店。海外トライアスロンの準備では、ひとつずつ別のサイトを調べる必要がありました。その手間を減らし、練習とレースに時間を使うためのサービスです。
            </p>
            <Link
              href="/about"
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 font-bold underline underline-offset-4 hover:text-lime"
            >
              KomeBoundについて
              <Icon name="arrowRight" size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto mt-16 max-w-3xl px-5 sm:mt-24" aria-labelledby="faq-heading">
        <SectionHeading id="faq-heading" title="よくある質問" />
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map((item) => (
            <details key={item.q} className="group [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-bold text-ink">
                {item.q}
                <Icon name="plus" size={20} className="transition-transform group-open:rotate-45" />
              </summary>
              <p className="pb-5 text-sm leading-relaxed text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <script
        type="application/ld+json"
        // Static content defined above; nothing user-supplied.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
    </div>
  );
}
