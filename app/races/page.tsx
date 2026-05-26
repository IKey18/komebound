import type { Metadata } from 'next';
import RaceList from '@/components/RaceList';
import { RACES } from '@/lib/races';

export const metadata: Metadata = {
  title: '海外レース一覧 — KomeBound',
  description:
    'IRONMAN・World Marathon Majors・HYROX・UTMBなど厳選海外レース。検索して、あなたの次の挑戦を見つけよう。',
};

export default function RacesPage() {
  const total = RACES.length;
  const sports = new Set(RACES.map((r) => r.sport)).size;
  const countries = new Set(RACES.map((r) => r.country)).size;

  return (
    <div>
      <section className="relative pt-6 pb-10 sm:pt-10 sm:pb-12 -mx-5 px-5 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="relative max-w-5xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-5 rounded-full border border-green-500/30 dark:border-lime-400/30 bg-green-500/5 dark:bg-lime-400/5 text-[11px] uppercase tracking-[0.2em] text-green-700 dark:text-lime-300">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 dark:bg-lime-400" />
            Race Directory
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tighter leading-[0.95] mb-5 text-gray-900 dark:text-white">
            次の挑戦を、<br />
            <span className="bg-gradient-to-r from-blue-600 via-green-500 to-green-600 dark:from-cyan-300 dark:via-emerald-300 dark:to-lime-300 bg-clip-text text-transparent">
              ここから探す。
            </span>
          </h1>

          <p className="text-gray-500 dark:text-zinc-400 text-base max-w-2xl leading-relaxed mb-6">
            世界のレースから厳選。気になる大会を見つけたら、ワンクリックで遠征プランを生成できます。
          </p>

          <div className="flex gap-8">
            {[
              { num: total, label: 'Races' },
              { num: sports, label: 'Sports' },
              { num: countries, label: 'Countries' },
            ].map((s) => (
              <div key={s.label}>
                <div className="text-2xl sm:text-3xl font-black bg-gradient-to-r from-blue-600 to-green-600 dark:from-cyan-300 dark:to-lime-300 bg-clip-text text-transparent">
                  {s.num}
                </div>
                <div className="text-[10px] uppercase tracking-[0.2em] text-gray-400 dark:text-zinc-500 font-semibold mt-1">
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto pt-4">
        <RaceList />
      </div>

      <section className="mt-20 max-w-3xl mx-auto text-center">
        <p className="text-[11px] uppercase tracking-[0.25em] text-gray-400 dark:text-zinc-500 font-semibold mb-3">
          Missing your race?
        </p>
        <h2 className="text-2xl font-black tracking-tight mb-3 text-gray-900 dark:text-white">
          載っていない大会があれば教えてください
        </h2>
        <p className="text-sm text-gray-500 dark:text-zinc-400 mb-5">
          コミュニティ提案で随時追加していきます。
        </p>
        <a
          href="mailto:hello@komebound.app?subject=Race%20suggestion"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-green-500 dark:hover:border-lime-400/60 text-xs uppercase tracking-[0.18em] font-bold text-gray-500 dark:text-zinc-300 hover:text-gray-900 dark:hover:text-white transition-all shadow-sm dark:shadow-none"
        >
          <span>✉</span>
          <span>Submit a Race</span>
        </a>
      </section>
    </div>
  );
}
