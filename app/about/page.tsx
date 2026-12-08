import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About — KomeBound',
  description: 'KomeBoundを作った理由と、使われている技術について。',
};

const TECH_STACK = [
  {
    category: 'Frontend',
    items: ['Next.js 15 (App Router)', 'React 19', 'TypeScript', 'Tailwind CSS'],
  },
  {
    category: 'Intelligence',
    items: ['Anthropic Claude (Haiku 5.5)', 'Web Search Tool', 'Prompt Caching'],
  },
  {
    category: 'Backend',
    items: ['Next.js Route Handlers', 'NDJSON Streaming', 'Upstash Redis', 'Rate Limiting', 'SSG'],
  },
  {
    category: 'Quality',
    items: ['Vitest', 'Playwright E2E', 'axe-core (WCAG 2.1 AA)', 'GitHub Actions'],
  },
  {
    category: 'Infrastructure',
    items: ['Vercel', 'Vercel Analytics'],
  },
];

const FEATURES = [
  { icon: '🛂', title: 'ビザ・入国情報', desc: 'パスポート別の要否、申請方法、サプリ持ち込み規制' },
  { icon: '✈️', title: 'フライト・空港移動', desc: 'ルート・所要時間・バイク輸送追加料金の目安' },
  { icon: '🏨', title: '宿泊エリア', desc: 'キッチン付き・荷物保管・会場アクセス' },
  { icon: '🍝', title: 'レース前後の食事', desc: 'カーボローディング対応店、食中毒リスク情報' },
  { icon: '🌡️', title: '気候・天候', desc: '熱中症・低体温リスクの具体的な数値と対策' },
  { icon: '🚴', title: '機材輸送', desc: '航空会社別の追加料金、梱包要件' },
  { icon: '💰', title: '通貨・決済', desc: 'カード利用可否、現金必須な場面' },
  { icon: '⚠️', title: '注意事項', desc: 'CBD・注射器等の持ち込み禁止物、治安情報' },
  { icon: '📱', title: '必須現地アプリ', desc: '配車・地図・翻訳・決済アプリ' },
];

const EXTRAS = [
  { icon: '🕐', title: '時差と現地入り日', desc: 'レース当日の夏時間まで反映した時差と、時差ボケから逆算した到着日' },
  { icon: '🗓', title: '準備タイムライン', desc: '宿・航空券・保険・入国手続き・機材を、大会日から逆算して日付で' },
  { icon: '🌙', title: '時差調整プラン', desc: '出発前の就寝・起床時刻と、現地での光の浴び方' },
];

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto">

      {/* Origin Story */}
      <section className="relative pt-6 pb-14 -mx-5 px-5 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-20 pointer-events-none" />
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 rounded-full border border-lime-400/30 bg-lime-400/5 text-[11px] uppercase tracking-[0.2em] text-lime-300">
            <span className="w-1.5 h-1.5 rounded-full bg-lime-400" />
            Why KomeBound
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tighter leading-[1.05] mb-8 text-white">
            遠征準備に、<br />
            <span className="bg-gradient-to-r from-cyan-300 via-emerald-300 to-lime-300 bg-clip-text text-transparent">
              もっといいものが必要だった。
            </span>
          </h1>

          <div className="prose prose-zinc prose-invert max-w-none space-y-5 text-zinc-300 leading-relaxed">
            <p>
              海外トライアスロンへの遠征を計画したとき、準備の煩雑さに気づいた。
              ビザの要否、バイクを航空輸送するときの追加料金、レース前日のカーボローディングができる店、
              現地で使える配車アプリ——それぞれ別のサイトを行き来しながら情報を集めていた。
            </p>
            <p>
              旅行系サービスは観光客向けで、アスリートが本当に知りたいことが載っていない。
              「大手スーパーで補給食が買える」ではなく「Tescoが徒歩5分にある」。
              「追加料金がかかる」ではなく「JALでバイク輸送は¥20,000前後」。
              そういう情報が、1ページに揃っていない。
            </p>
            <p>
              だったら作ろうと思った。それがKomeBoundの始まり。
            </p>
          </div>
        </div>
      </section>

      {/* Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-zinc-800 to-transparent my-12" />

      {/* What it does */}
      <section className="mb-16">
        <p className="text-[11px] uppercase tracking-[0.25em] text-lime-400 font-bold mb-3">
          What it does
        </p>
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white mb-6">
          レース名を入力するだけで、<br />9セクションが1ページに。
        </h2>
        <p className="text-zinc-400 text-sm leading-relaxed mb-8">
          最新の現地情報を自動で検索・整理。
          一般旅行者向けの情報ではなく、アスリートが遠征で実際に失敗・困惑するポイントに絞って生成します。
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/40"
            >
              <span className="text-xl mb-2 block">{f.icon}</span>
              <p className="text-sm font-bold text-white mb-1">{f.title}</p>
              <p className="text-xs text-zinc-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        <h3 className="mt-10 text-lg font-black text-white mb-2">一覧の大会なら、渡航の基本も</h3>
        <p className="text-zinc-400 text-sm leading-relaxed mb-5">
          変わりにくく、間違えると困る情報は検索に任せず、検証済みのデータから計算して表示します。
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {EXTRAS.map((f) => (
            <div key={f.title} className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/40">
              <span className="text-xl mb-2 block">{f.icon}</span>
              <p className="text-sm font-bold text-white mb-1">{f.title}</p>
              <p className="text-xs text-zinc-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-zinc-800 to-transparent mb-12" />

      {/* Tech stack */}
      <section className="mb-16">
        <p className="text-[11px] uppercase tracking-[0.25em] text-lime-400 font-bold mb-3">
          Tech Stack
        </p>
        <h2 className="text-2xl font-black tracking-tight text-white mb-6">
          使用技術
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {TECH_STACK.map((layer) => (
            <div key={layer.category}>
              <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 font-bold mb-2">
                {layer.category}
              </p>
              <ul className="space-y-1.5">
                {layer.items.map((item) => (
                  <li
                    key={item}
                    className="text-xs text-zinc-300 flex items-center gap-1.5"
                  >
                    <span className="w-1 h-1 rounded-full bg-lime-400 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 p-5 rounded-xl border border-zinc-800 bg-zinc-900/40">
          <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-400 font-bold mb-3">
            Architecture Highlights
          </p>
          <ul className="space-y-2.5">
            {[
              'リアルタイムweb検索 + 構造化JSON生成で、9セクションを1回のリクエストで取得',
              '生成中は実際の検索クエリと執筆中のセクションをストリーミング表示（擬似プログレスバーを廃止）',
              'モデル出力を検証・正規化してから保存。出典URLは http(s) のみ通し、不正なリンクを画面に出さない',
              'SHA-256キー × Upstash Redis のキャッシュで同一条件のAPI再呼び出しを排除し、共有URLを実現',
              'キャッシュミス時だけIP単位のレート制限をかけ、公開エンドポイントのAPI費用を保護',
              'generateStaticParamsによる全レースページのSSGとsitemap.ts自動生成でSEO対応。大会ごとにOG画像も生成',
              '時差・入国条件・電源などは生成させず静的データから計算。Intl APIで開催日の夏時間を反映し、単体テストで固定',
              'プリレンダーしたページは、サーバー（UTC）と閲覧者のタイムゾーンが違ってもハイドレーションが崩れないよう設計',
              'Playwright E2E（デスクトップ + モバイル）とaxeのアクセシビリティ検査をCIで実行。生成APIはスタブするのでコストゼロ',
            ].map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-zinc-300">
                <span className="text-lime-400 flex-shrink-0 mt-0.5">→</span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-zinc-800 to-transparent mb-12" />

      {/* Links */}
      <section className="mb-16">
        <p className="text-[11px] uppercase tracking-[0.25em] text-lime-400 font-bold mb-5">
          Links
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:border-lime-400/60 text-sm font-semibold text-zinc-200 hover:text-lime-300 transition-all"
          >
            <span>🏁</span>
            アプリを使ってみる
          </Link>
        </div>
      </section>

    </div>
  );
}
