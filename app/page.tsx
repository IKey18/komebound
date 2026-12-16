import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import InputForm from '@/components/InputForm';
import RecentPlans from '@/components/RecentPlans';
import Flag from '@/components/Flag';
import SectionHeading from '@/components/SectionHeading';
import Icon, { IconName, SECTION_ICONS, SPORT_ICONS } from '@/components/ui/Icon';
import { badge, card, cardLink, link } from '@/components/ui/styles';
import { RACES } from '@/lib/races';
import { raceTravel, typicalRaceDate } from '@/lib/travel';
import { SAMPLE_BRIEFING } from '@/lib/sample';
import { SECTION_KEYS } from '@/lib/types';
import { plainTitle, previewLine } from '@/lib/text';

// "Upcoming races" depends on today's month.
export const revalidate = 86400;

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1530549387789-4c1017266635?w=2000&q=70&auto=format&fit=crop';
const ACTION_IMAGE =
  'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=2000&q=70&auto=format&fit=crop';

const STEPS = [
  {
    no: '01',
    title: '大会名を入れる',
    desc: '大会名か開催地、出発地、パスポート、種目を選ぶだけ。一覧にない大会でも自由に入力できます。',
  },
  {
    no: '02',
    title: '最新情報を調べて整理',
    desc: '公式サイトや現地情報をその場で検索。進み具合はリアルタイムで表示され、約60秒で揃います。',
  },
  {
    no: '03',
    title: '1ページの遠征プラン',
    desc: '9つの項目を出発前・移動・現地の順に整理。参照元リンク付きで、共有・PDF保存・カレンダー登録も。',
  },
];

const EXTRAS: { icon: IconName; title: string; desc: string }[] = [
  { icon: 'clock', title: '時差と現地入り日', desc: '開催時期の夏時間まで反映した時差と、時差ボケから逆算した到着日の目安' },
  { icon: 'calendar', title: '準備タイムライン', desc: '宿・航空券・保険・入国手続き・機材をレース日から逆算して日付で表示' },
  { icon: 'check', title: '種目別チェックリスト', desc: 'バイクケースからジェルまで。チェック状態はブラウザに保存' },
  { icon: 'plug', title: '入国・電源・通貨', desc: '日本国籍での入国条件、プラグ形状、緊急番号、チップ文化を国別に' },
];

const VALUE_PROPS: { icon: IconName; title: string; desc: string }[] = [
  {
    icon: 'run',
    title: '競技者が設計',
    desc: 'アスリート自身が遠征準備で困った経験から設計。本当に必要な情報だけを残しました。',
  },
  {
    icon: 'link',
    title: '参照元のリンク付き',
    desc: '各項目に参照元のリンク付き。気になる情報はその場で一次情報を確かめられます。',
  },
  {
    icon: 'list',
    title: '必要なことを1ページに',
    desc: 'ビザ・移動・食事・天気・機材・通貨・治安・アプリ。9項目を1ページに集約。',
  },
  {
    icon: 'clock',
    title: '調べる時間を練習へ',
    desc: '何時間もの調査を1分に。練習とレース本番に集中する時間を取り戻します。',
  },
];

const FAQ = [
  {
    q: '料金はかかりますか？',
    a: '無料です。会員登録も必要ありません。',
  },
  {
    q: '情報はどこから来ていますか？正確ですか？',
    a: '作成のたびに大会公式サイトや政府機関、現地情報をウェブ検索して整理し、各項目に参照元リンクを付けています。ただし内容は参考情報です。ビザ・入国条件・持ち込み制限などの重要事項は、必ず公式機関で確認してください。',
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
    a: 'サーバーに保存されるのは、入力した大会名・出発地・国籍・種目・出発日と、作成したプランだけです。同じ条件のプランは30日間再利用されるため、2回目以降はすぐに表示されます。連続作成の制限のためにIPアドレスを短時間だけ数えますが、プランとは結び付けません。氏名やメールアドレスなどの入力は不要です。',
  },
];

function monthsAhead(month: number, current: number): number {
  return (month - current + 12) % 12;
}

function upcomingRaces(count: number) {
  const now = new Date();
  const [current, day] = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', month: 'numeric', day: 'numeric' })
    .format(now)
    .split('/')
    .map(Number);
  // Only the month is known, so after mid-month this month's races are treated as over.
  const key = (month: number) => (month === current && day > 15 ? 12 : monthsAhead(month, current));
  return [...RACES]
    .sort((a, b) => key(a.month) - key(b.month))
    .slice(0, count)
    .map((race) => ({ race, travel: raceTravel(race, typicalRaceDate(race, now)) }));
}

function formatOffset(hours: number | undefined): string {
  if (hours === undefined) return '';
  if (hours === 0) return '時差なし';
  return `時差 ${hours > 0 ? '+' : '−'}${Math.abs(hours)}h`;
}

export default function Home() {
  const upcoming = upcomingRaces(8);
  const sampleRows = SECTION_KEYS.slice(0, 5).map((key) => {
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
    <div className="relative">
      {/* Hero */}
      <section className="on-dark relative -mx-5 overflow-hidden bg-forest px-5 pb-20 pt-14 text-center text-white sm:mx-0 sm:rounded-lg sm:pb-24 sm:pt-20">
        <Image src={HERO_IMAGE} alt="" fill priority sizes="100vw" className="object-cover object-center opacity-30" />

        <div className="relative mx-auto max-w-3xl">
          <h1 className="mb-6 text-4xl font-bold leading-tight min-[400px]:text-5xl sm:text-7xl">
            海外レースを、
            <br />
            迷わず走れ。
          </h1>

          <p className="mx-auto max-w-xl text-base leading-relaxed sm:text-lg">
            レース名を入れるだけで、ビザ・移動・食事・天気・機材輸送まで。
            <br className="hidden sm:inline" />
            あなたの遠征準備が、1ページに揃う。
          </p>
        </div>
      </section>

      {/* Form */}
      <section className="relative mx-auto -mt-10 max-w-2xl" aria-labelledby="form-heading">
        <div className={`${card} p-5 sm:p-8`}>
          <h2 id="form-heading" className="mb-6 text-xl font-bold text-ink">
            遠征条件を入力
          </h2>
          <Suspense fallback={<div className="h-96 animate-pulse rounded bg-sunken" />}>
            <InputForm />
          </Suspense>
        </div>
        <p className="mt-4 text-center text-sm text-muted">
          どんなプランができるか先に見たい方は{' '}
          <Link href="/sample" className={link}>
            サンプルを見る
          </Link>
        </p>
      </section>

      <RecentPlans />

      {/* How it works */}
      <section className="mt-24 max-w-5xl mx-auto" aria-labelledby="how-heading">
        <SectionHeading id="how-heading" title="60秒で、遠征の全体像を。" />
        <ol className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step.no} className="border-t-2 border-ink pt-4">
              <p className="mb-2 font-display text-3xl font-bold leading-none text-ink" aria-hidden>
                {Number(step.no)}
              </p>
              <h3 className="mb-2 text-lg font-bold text-ink">{step.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{step.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* What you get */}
      <section className="mt-24 max-w-5xl mx-auto" aria-labelledby="get-heading">
        <SectionHeading
          id="get-heading"
          title="調べた結果を、使える形で。"
          description="9項目の遠征プランに加えて、一覧に載っている大会では渡航の基本情報と準備スケジュールも自動で付きます。"
        />
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-6 items-start">
          <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {EXTRAS.map((item) => (
              <li key={item.title} className="border-t border-line pt-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <Icon name={item.icon} />
                  <h3 className="text-sm font-bold text-ink">{item.title}</h3>
                </div>
                <p className="text-sm text-muted leading-relaxed">{item.desc}</p>
              </li>
            ))}
          </ul>

          <Link
            href="/sample"
            className={`${cardLink} block overflow-hidden`}
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-line">
              <Flag country="Australia" size={14} />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted font-bold">サンプルプラン</p>
                <p className="text-sm font-bold text-ink truncate">{SAMPLE_BRIEFING.raceName}</p>
              </div>
              <span className="text-sm font-bold text-moss underline underline-offset-4">全部見る</span>
            </div>
            <ul className="divide-y divide-line">
              {sampleRows.map((row) => (
                <li key={row.key} className="px-5 py-3">
                  <p className="mb-1 flex items-center gap-2 text-sm font-bold text-ink">
                    <Icon name={SECTION_ICONS[row.key]} size={16} />
                    {plainTitle(row.title)}
                  </p>
                  <p className="line-clamp-2 text-sm leading-relaxed text-muted">{row.line}</p>
                </li>
              ))}
            </ul>
            <p className="border-t border-line px-5 py-3 text-sm text-muted">
              ほか 機材輸送・通貨・注意事項・現地アプリ
            </p>
          </Link>
        </div>
      </section>

      {/* Upcoming races */}
      <section className="mt-24 max-w-6xl mx-auto" aria-labelledby="upcoming-heading">
        <div className="flex items-end justify-between gap-4">
          <SectionHeading id="upcoming-heading" title="これから開催の海外レース" />
          <Link
            href="/races"
            className={`${link} mb-5 shrink-0 text-sm`}
          >
            全{RACES.length}大会を見る
          </Link>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {upcoming.map(({ race, travel }) => (
            <li key={race.slug}>
              <Link
                href={`/races/${race.slug}`}
                className={`${cardLink} flex h-full flex-col p-4`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Flag country={race.country} size={12} />
                  <span className="text-xs font-bold text-muted truncate">
                    {race.city}
                  </span>
                  <Icon name={SPORT_ICONS[race.sport]} className="ml-auto" />
                </div>
                <p className="mb-3 font-display text-xl font-bold leading-tight text-ink">
                  {race.name}
                </p>
                <div className="mt-auto flex items-center gap-2 text-xs text-muted tabular-nums">
                  <span className={badge()}>{race.month}月</span>
                  <span>{formatOffset(travel.jetLag?.offsetHours)}</span>
                  {travel.flightHours !== undefined && race.country !== 'Japan' && (
                    <span>· 約{travel.flightHours}h</span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Manifesto */}
      <section className="on-dark relative -mx-5 mt-24 overflow-hidden bg-forest px-5 py-20 text-white sm:mx-0 sm:rounded-lg sm:px-12">
        <Image src={ACTION_IMAGE} alt="" fill sizes="100vw" className="object-cover object-center opacity-30" />

        <div className="relative max-w-5xl mx-auto">
          <div className="max-w-xl">
            <h2 className="text-3xl sm:text-5xl font-bold leading-[1.05] mb-5">
              限界に挑む、
              <br />
              すべてのアスリートへ。
            </h2>
            <p className="text-sm sm:text-base leading-relaxed">
              海を渡り、未知の地で自己ベストを狙う。 遠征の準備で消耗するな。KomeBoundは、トレーニング外の煩雑な調査を、たった1ページで終わらせる。
            </p>

            <div className="mt-8 flex gap-6 sm:gap-10">
              {[
                { num: String(RACES.length), label: '掲載大会' },
                { num: '9', label: '調べる項目' },
                { num: '60秒', label: '作成時間の目安' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="font-display text-4xl font-bold">
                    {stat.num}
                  </div>
                  <div className="text-xs text-muted-on-dark font-bold mt-1">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="mt-24 max-w-5xl mx-auto" aria-labelledby="why-heading">
        <SectionHeading id="why-heading" title="ビザの確認だけで終わらない、競技者のための準備" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {VALUE_PROPS.map((item) => (
            <div
              key={item.title}
              className="border-t border-line pt-4"
            >
              <Icon name={item.icon} size={24} className="mb-3" />
              <h3 className="text-base font-bold text-ink mb-2">{item.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mt-24 max-w-3xl mx-auto" aria-labelledby="faq-heading">
        <SectionHeading id="faq-heading" title="よくある質問" />
        <div className="divide-y divide-line border-y border-line">
          {FAQ.map((item) => (
            <details key={item.q} className="group py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-base font-bold text-ink">
                {item.q}
                <Icon name="plus" size={20} className="transition-transform group-open:rotate-45" />
              </summary>
              <p className="mt-3 text-sm text-muted leading-relaxed">{item.a}</p>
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
