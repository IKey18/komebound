import Image from 'next/image';
import { Suspense } from 'react';
import InputForm from '@/components/InputForm';
import RecentPlans from '@/components/RecentPlans';

const VALUE_PROPS = [
  {
    icon: '👟',
    title: 'Built by Athletes',
    desc: 'アスリート自身が遠征準備で困った経験から設計。本当に必要な情報だけを残しました。',
  },
  {
    icon: '🛡️',
    title: 'Verified & Updated',
    desc: '公式機関・現地情報を最新クロールで参照。古い情報で判断ミスを防ぎます。',
  },
  {
    icon: '🌐',
    title: 'Everything in One Page',
    desc: 'ビザ・移動・食事・天気・機材・通貨・治安・アプリ。9セクションを1ページに集約。',
  },
  {
    icon: '⚡',
    title: 'More Focus, Less Stress',
    desc: '何時間もの調査を1分に。練習とレース本番に集中する時間を取り戻します。',
  },
];

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1530549387789-4c1017266635?w=2000&q=70&auto=format&fit=crop';
const ACTION_IMAGE =
  'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?w=2000&q=70&auto=format&fit=crop';

export default function Home() {
  return (
    <div className="relative">
      <section className="relative pt-6 pb-16 sm:pt-10 sm:pb-20 -mx-5 px-5">
        <div className="absolute inset-0 overflow-hidden">
          <Image
            src={HERO_IMAGE}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-20 dark:opacity-30 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-gray-50/60 via-gray-50/85 to-gray-50 dark:from-zinc-950/60 dark:via-zinc-950/85 dark:to-zinc-950" />
          <div className="absolute inset-0 grid-bg opacity-30" />
        </div>

        <div className="relative max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 rounded-full border border-green-500/30 dark:border-lime-400/30 bg-green-500/5 dark:bg-lime-400/5 backdrop-blur text-[11px] uppercase tracking-[0.2em] text-green-700 dark:text-lime-300">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 dark:bg-lime-400 animate-pulse" />
            Race Trip Plan
          </div>

          <h1 className="text-5xl sm:text-7xl font-black tracking-tighter leading-[0.95] mb-6">
            <span className="block text-gray-900 dark:text-white">海外レースを、</span>
            <span className="block">
              <span className="bg-gradient-to-r from-blue-600 via-green-500 to-green-600 dark:from-cyan-300 dark:via-emerald-300 dark:to-lime-300 bg-clip-text text-transparent">
                迷わず
              </span>
              <span className="text-gray-900 dark:text-white">走れ。</span>
            </span>
          </h1>

          <p className="text-gray-600 dark:text-zinc-300 text-base sm:text-lg max-w-xl mx-auto leading-relaxed">
            レース名を入れるだけで、ビザ・移動・食事・天気・機材輸送まで。
            <br className="hidden sm:inline" />
            あなたの遠征準備が、1ページに揃う。
          </p>

          <div className="mt-6 flex items-center justify-center gap-6 text-xs uppercase tracking-[0.18em] text-gray-400 dark:text-zinc-400 font-medium">
            <span>🏊 Triathlon</span>
            <span className="text-gray-300 dark:text-zinc-700">|</span>
            <span>🏃 Marathon</span>
            <span className="text-gray-300 dark:text-zinc-700">|</span>
            <span>💪 Hyrox</span>
          </div>
        </div>
      </section>

      <section className="max-w-2xl mx-auto -mt-4">
        <div className="relative">
          <div className="absolute -inset-px bg-gradient-to-r from-cyan-400/20 via-emerald-400/15 to-lime-400/20 dark:from-cyan-400/30 dark:via-emerald-400/20 dark:to-lime-400/30 rounded-2xl blur-sm" />
          <div className="relative bg-white dark:bg-zinc-950 border border-gray-200 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100 dark:border-zinc-800">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-green-600 dark:text-lime-400 font-semibold">
                  Step 01
                </p>
                <h2 className="text-xl font-bold mt-0.5 text-gray-900 dark:text-white">遠征条件を入力</h2>
              </div>
              <span className="text-3xl">🏁</span>
            </div>
            <Suspense fallback={<div className="h-96 animate-pulse bg-gray-100 dark:bg-zinc-900/40 rounded" />}>
              <InputForm />
            </Suspense>
          </div>
        </div>
      </section>

      <RecentPlans />

      <section className="mt-24 relative -mx-5 px-5 py-20 overflow-hidden">
        <Image
          src={ACTION_IMAGE}
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-center opacity-30 dark:opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-gray-50 dark:from-zinc-950 via-gray-50/70 dark:via-zinc-950/70 to-gray-50/30 dark:to-zinc-950/30" />
        <div className="absolute inset-0 bg-gradient-to-b from-gray-50/40 dark:from-zinc-950/40 via-transparent to-gray-50/40 dark:to-zinc-950/40" />

        <div className="relative max-w-5xl mx-auto">
          <div className="max-w-xl">
            <p className="text-[11px] uppercase tracking-[0.25em] text-green-600 dark:text-lime-400 font-semibold mb-3">
              For Every Endurance Athlete
            </p>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tighter leading-[1.05] mb-5 text-gray-900 dark:text-white">
              限界に挑む、<br />
              <span className="bg-gradient-to-r from-blue-600 to-green-600 dark:from-cyan-300 dark:to-lime-300 bg-clip-text text-transparent">
                すべてのアスリートへ。
              </span>
            </h2>
            <p className="text-gray-600 dark:text-zinc-300 text-sm sm:text-base leading-relaxed">
              海を渡り、未知の地で自己ベストを狙う。
              遠征の準備で消耗するな。KomeBoundは、トレーニング外の煩雑な調査を、たった1ページで終わらせる。
            </p>

            <div className="mt-8 flex gap-6 sm:gap-10">
              {[
                { num: '9', label: 'Sections' },
                { num: '60s', label: 'To Generate' },
                { num: '1', label: 'Page' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-blue-600 to-green-600 dark:from-cyan-300 dark:to-lime-300 bg-clip-text text-transparent">
                    {stat.num}
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-gray-400 dark:text-zinc-500 font-semibold mt-1">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-24 max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-[11px] uppercase tracking-[0.25em] text-blue-600 dark:text-cyan-300 font-semibold mb-3">
            Why Racers Choose KomeBound
          </p>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight text-gray-900 dark:text-white">
            アスリート目線の遠征インテル。<br />
            <span className="bg-gradient-to-r from-blue-600 to-green-600 dark:from-cyan-300 dark:to-lime-300 bg-clip-text text-transparent">
              ただのビザチェッカーじゃない。
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {VALUE_PROPS.map((item) => (
            <div
              key={item.title}
              className="group relative bg-white dark:bg-zinc-900/50 backdrop-blur rounded-xl border border-gray-200 dark:border-zinc-800 hover:border-green-400/60 dark:hover:border-lime-400/40 shadow-sm dark:shadow-none p-5 transition-all duration-300"
            >
              <div className="absolute top-0 left-5 right-5 h-px bg-gradient-to-r from-transparent via-green-400/40 dark:via-lime-400/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="text-2xl mb-3">{item.icon}</div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2">{item.title}</h3>
              <p className="text-xs text-gray-500 dark:text-zinc-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-20 max-w-4xl mx-auto">
        <p className="text-center text-[11px] uppercase tracking-[0.25em] text-gray-400 dark:text-zinc-500 mb-5">
          What you get · 9 sections
        </p>
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-9 gap-2">
          {[
            { icon: '🛂', label: 'Visa' },
            { icon: '✈️', label: 'Flight' },
            { icon: '🏨', label: 'Stay' },
            { icon: '🍝', label: 'Food' },
            { icon: '🌡️', label: 'Weather' },
            { icon: '🚴', label: 'Gear' },
            { icon: '💰', label: 'Money' },
            { icon: '⚠️', label: 'Alert' },
            { icon: '📱', label: 'Apps' },
          ].map((item) => (
            <div
              key={item.label}
              className="aspect-square flex flex-col items-center justify-center rounded-lg border border-gray-200 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-900/40 hover:border-green-400/60 dark:hover:border-lime-400/40 hover:bg-white dark:hover:bg-zinc-900 transition-all"
            >
              <span className="text-xl mb-1">{item.icon}</span>
              <span className="text-[10px] uppercase tracking-wider text-gray-400 dark:text-zinc-500 font-medium">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
