import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import InputForm from '@/components/InputForm';
import RecentPlans from '@/components/RecentPlans';
import Flag from '@/components/Flag';
import SectionHeading from '@/components/SectionHeading';
import { RACES, SPORT_ICON } from '@/lib/races';
import { raceTravel, typicalRaceDate } from '@/lib/travel';
import { SAMPLE_BRIEFING } from '@/lib/sample';
import { SECTION_KEYS } from '@/lib/types';
import { previewLine } from '@/lib/text';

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

const EXTRAS = [
  { icon: '🕐', title: '時差と現地入り日', desc: '開催時期の夏時間まで反映した時差と、時差ボケから逆算した到着日の目安' },
  { icon: '🗓', title: '準備タイムライン', desc: '宿・航空券・保険・入国手続き・機材をレース日から逆算して日付で表示' },
  { icon: '✅', title: '種目別チェックリスト', desc: 'バイクケースからジェルまで。チェック状態はブラウザに保存' },
  { icon: '🔌', title: '入国・電源・通貨', desc: '日本国籍での入国条件、プラグ形状、緊急番号、チップ文化を国別に' },
];

const VALUE_PROPS = [
  {
    icon: '👟',
    title: 'Built by Athletes',
    desc: 'アスリート自身が遠征準備で困った経験から設計。本当に必要な情報だけを残しました。',
  },
  {
    icon: '🔗',
    title: 'Sources Attached',
    desc: '各項目に参照元のリンク付き。気になる情報はその場で一次情報を確かめられます。',
  },
  {
    icon: '🌐',
    title: 'Everything in One Page',
    desc: 'ビザ・移動・食事・天気・機材・通貨・治安・アプリ。9項目を1ページに集約。',
  },
  {
    icon: '⚡',
    title: 'More Focus, Less Stress',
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
      <section className="relative pt-6 pb-16 sm:pt-10 sm:pb-20 -mx-5 px-5">
        <div className="absolute inset-0 overflow-hidden">
          <Image
            src={HERO_IMAGE}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-30 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/60 via-zinc-950/85 to-zinc-950" />
          <div className="absolute inset-0 grid-bg opacity-30" />
        </div>

        <div className="relative max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 rounded-full border border-lime-400/30 bg-lime-400/5 backdrop-blur text-[11px] uppercase tracking-[0.2em] text-lime-300">
            <span className="w-1.5 h-1.5 rounded-full bg-lime-400 animate-pulse" />
            Race Trip Plan · {RACES.length} races
          </div>

          <h1 className="text-5xl sm:text-7xl font-black tracking-tighter leading-[0.95] mb-6">
            <span className="block text-white">海外レースを、</span>
            <span className="block">
              <span className="bg-gradient-to-r from-cyan-300 via-emerald-300 to-lime-300 bg-clip-text text-transparent">
                迷わず
              </span>
              <span className="text-white">走れ。</span>
            </span>
          </h1>

          <p className="text-zinc-300 text-base sm:text-lg max-w-xl mx-auto leading-relaxed">
            レース名を入れるだけで、ビザ・移動・食事・天気・機材輸送まで。
            <br className="hidden sm:inline" />
            あなたの遠征準備が、1ページに揃う。
          </p>

          <div className="mt-6 flex items-center justify-center gap-4 sm:gap-6 text-xs uppercase tracking-[0.18em] text-zinc-400 font-medium flex-wrap">
            <span>🏊 Triathlon</span>
            <span className="hidden sm:inline text-zinc-700" aria-hidden>|</span>
            <span>🏃 Marathon</span>
            <span className="hidden sm:inline text-zinc-700" aria-hidden>|</span>
            <span>💪 Hyrox</span>
            <span className="hidden sm:inline text-zinc-700" aria-hidden>|</span>
            <span>🥾 Ultra</span>
          </div>
        </div>
      </section>

      {/* Form */}
      <section className="max-w-2xl mx-auto -mt-4" aria-labelledby="form-heading">
        <div className="relative">
          <div className="absolute -inset-px bg-gradient-to-r from-cyan-400/30 via-emerald-400/20 to-lime-400/30 rounded-2xl blur-sm" />
          <div className="relative bg-zinc-950 border border-zinc-800 rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-zinc-800">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-lime-400 font-semibold">Step 01</p>
                <h2 id="form-heading" className="text-xl font-bold mt-0.5 text-white">
                  遠征条件を入力
                </h2>
              </div>
              <span className="text-3xl" aria-hidden>🏁</span>
            </div>
            <Suspense fallback={<div className="h-96 animate-pulse bg-zinc-900/40 rounded" />}>
              <InputForm />
            </Suspense>
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-zinc-400">
          どんなプランができるか先に見たい方は{' '}
          <Link href="/sample" className="font-bold text-lime-300 hover:text-lime-200 underline underline-offset-4">
            サンプルを見る →
          </Link>
        </p>
      </section>

      <RecentPlans />

      {/* How it works */}
      <section className="mt-24 max-w-5xl mx-auto" aria-labelledby="how-heading">
        <SectionHeading id="how-heading" eyebrow="How it works" title="60秒で、遠征の全体像を。" />
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STEPS.map((step) => (
            <li key={step.no} className="relative rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 overflow-hidden">
              <span
                className="absolute -top-3 -right-1 text-7xl font-black text-zinc-800/60 select-none tabular-nums"
                aria-hidden
              >
                {step.no}
              </span>
              <p className="relative text-[11px] font-black uppercase tracking-[0.2em] text-lime-400 mb-2">
                Step {step.no}
              </p>
              <h3 className="relative text-lg font-black text-white mb-2">{step.title}</h3>
              <p className="relative text-sm text-zinc-400 leading-relaxed">{step.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* What you get */}
      <section className="mt-24 max-w-5xl mx-auto" aria-labelledby="get-heading">
        <SectionHeading
          id="get-heading"
          eyebrow="What you get"
          title="調べた結果を、使える形で。"
          description="9項目の遠征プランに加えて、一覧に載っている大会では渡航の基本情報と準備スケジュールも自動で付きます。"
        />
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-6 items-start">
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {EXTRAS.map((item) => (
              <li key={item.title} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <span aria-hidden>{item.icon}</span>
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
              </li>
            ))}
          </ul>

          <Link
            href="/sample"
            className="group block rounded-2xl border border-zinc-800 bg-zinc-950 hover:border-lime-400/50 transition-colors overflow-hidden"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-zinc-800 bg-zinc-900/50">
              <Flag country="Australia" size={14} />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 font-bold">Sample plan</p>
                <p className="text-sm font-black text-white truncate">{SAMPLE_BRIEFING.raceName}</p>
              </div>
              <span className="text-[10px] uppercase tracking-[0.18em] font-black text-lime-300 group-hover:translate-x-0.5 transition-transform">
                全部見る →
              </span>
            </div>
            <ul className="divide-y divide-zinc-800/70">
              {sampleRows.map((row) => (
                <li key={row.key} className="px-5 py-3">
                  <p className="text-[11px] font-bold text-zinc-300 mb-0.5">{row.title}</p>
                  <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">{row.line}</p>
                </li>
              ))}
            </ul>
            <p className="px-5 py-3 text-[11px] text-zinc-400 bg-gradient-to-t from-zinc-900/60 to-transparent">
              …ほか 機材輸送・通貨・注意事項・現地アプリ
            </p>
          </Link>
        </div>
      </section>

      {/* Upcoming races */}
      <section className="mt-24 max-w-6xl mx-auto" aria-labelledby="upcoming-heading">
        <div className="flex items-end justify-between gap-4">
          <SectionHeading id="upcoming-heading" eyebrow="Upcoming" title="これから開催の海外レース" />
          <Link
            href="/races"
            className="shrink-0 mb-5 text-[11px] uppercase tracking-[0.18em] font-bold text-zinc-300 hover:text-lime-300 transition-colors"
          >
            全{RACES.length}大会 →
          </Link>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {upcoming.map(({ race, travel }) => (
            <li key={race.slug}>
              <Link
                href={`/races/${race.slug}`}
                className="group flex flex-col h-full rounded-xl border border-zinc-800 bg-zinc-900/40 hover:border-lime-400/40 hover:bg-zinc-900 p-4 transition-all"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Flag country={race.country} size={12} />
                  <span className="text-[10px] uppercase tracking-[0.16em] font-bold text-zinc-400 truncate">
                    {race.city}
                  </span>
                  <span className="ml-auto text-sm" aria-hidden>
                    {SPORT_ICON[race.sport]}
                  </span>
                </div>
                <p className="text-sm font-bold text-white group-hover:text-lime-300 transition-colors leading-snug mb-3">
                  {race.name}
                </p>
                <div className="mt-auto flex items-center gap-2 text-[11px] text-zinc-400 tabular-nums">
                  <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-200 font-bold">{race.monthLabel}</span>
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
      <section className="mt-24 relative -mx-5 px-5 py-20 overflow-hidden">
        <Image src={ACTION_IMAGE} alt="" fill sizes="100vw" className="object-cover object-center opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/70 to-zinc-950/30" />
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/40 via-transparent to-zinc-950/40" />

        <div className="relative max-w-5xl mx-auto">
          <div className="max-w-xl">
            <p className="text-[11px] uppercase tracking-[0.25em] text-lime-400 font-semibold mb-3">
              For Every Endurance Athlete
            </p>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tighter leading-[1.05] mb-5 text-white">
              限界に挑む、
              <br />
              <span className="bg-gradient-to-r from-cyan-300 to-lime-300 bg-clip-text text-transparent">
                すべてのアスリートへ。
              </span>
            </h2>
            <p className="text-zinc-300 text-sm sm:text-base leading-relaxed">
              海を渡り、未知の地で自己ベストを狙う。 遠征の準備で消耗するな。KomeBoundは、トレーニング外の煩雑な調査を、たった1ページで終わらせる。
            </p>

            <div className="mt-8 flex gap-6 sm:gap-10">
              {[
                { num: String(RACES.length), label: 'Races' },
                { num: '9', label: 'Sections' },
                { num: '60s', label: 'To Generate' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-cyan-300 to-lime-300 bg-clip-text text-transparent">
                    {stat.num}
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 font-semibold mt-1">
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
        <div className="text-center mb-12">
          <p className="text-[11px] uppercase tracking-[0.25em] text-cyan-300 font-semibold mb-3">
            Why Racers Choose KomeBound
          </p>
          <h2 id="why-heading" className="text-3xl sm:text-4xl font-black tracking-tight leading-tight text-white">
            アスリート目線の遠征インテル。
            <br />
            <span className="bg-gradient-to-r from-cyan-300 to-lime-300 bg-clip-text text-transparent">
              ただのビザチェッカーじゃない。
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {VALUE_PROPS.map((item) => (
            <div
              key={item.title}
              className="group relative bg-zinc-900/50 backdrop-blur rounded-xl border border-zinc-800 hover:border-lime-400/40 p-5 transition-all duration-300"
            >
              <div className="absolute top-0 left-5 right-5 h-px bg-gradient-to-r from-transparent via-lime-400/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="text-2xl mb-3" aria-hidden>
                {item.icon}
              </div>
              <h3 className="text-base font-bold text-white mb-2">{item.title}</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mt-24 max-w-3xl mx-auto" aria-labelledby="faq-heading">
        <SectionHeading id="faq-heading" eyebrow="FAQ" title="よくある質問" />
        <div className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/30">
          {FAQ.map((item) => (
            <details key={item.q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-sm font-bold text-white">
                {item.q}
                <span
                  className="shrink-0 w-6 h-6 rounded-full border border-zinc-700 flex items-center justify-center text-zinc-400 group-open:rotate-45 transition-transform"
                  aria-hidden
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm text-zinc-400 leading-relaxed">{item.a}</p>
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
