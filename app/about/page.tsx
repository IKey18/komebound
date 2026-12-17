import type { Metadata } from 'next';
import Link from 'next/link';
import SectionHeading from '@/components/SectionHeading';
import Icon, { IconName } from '@/components/ui/Icon';
import { button, card } from '@/components/ui/styles';
import { allPhotos } from '@/lib/photos';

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
    items: ['Vitest', 'Playwright E2E', 'axe-core (WCAG 2.2 AA)', 'GitHub Actions'],
  },
  {
    category: 'Infrastructure',
    items: ['Vercel', 'Vercel Analytics'],
  },
];

const FEATURES: { icon: IconName; title: string; desc: string }[] = [
  { icon: 'passport', title: 'ビザ・入国情報', desc: 'パスポート別の要否、申請方法、サプリ持ち込み規制' },
  { icon: 'plane', title: 'フライト・空港移動', desc: 'ルート・所要時間・バイク輸送追加料金の目安' },
  { icon: 'bed', title: '宿泊エリア', desc: 'キッチン付き・荷物保管・会場アクセス' },
  { icon: 'utensils', title: 'レース前後の食事', desc: 'カーボローディング対応店、食中毒リスク情報' },
  { icon: 'thermometer', title: '気候・天候', desc: '熱中症・低体温リスクの具体的な数値と対策' },
  { icon: 'luggage', title: '機材輸送', desc: '航空会社別の追加料金、梱包要件' },
  { icon: 'wallet', title: '通貨・決済', desc: 'カード利用可否、現金必須な場面' },
  { icon: 'alert', title: '注意事項', desc: 'CBD・注射器等の持ち込み禁止物、治安情報' },
  { icon: 'phone', title: '必須現地アプリ', desc: '配車・地図・翻訳・決済アプリ' },
];

const EXTRAS: { icon: IconName; title: string; desc: string }[] = [
  { icon: 'clock', title: '時差と現地入り日', desc: 'レース当日の夏時間まで反映した時差と、時差ボケから逆算した到着日' },
  { icon: 'calendar', title: '準備タイムライン', desc: '宿・航空券・保険・入国手続き・機材を、大会日から逆算して日付で' },
  { icon: 'moon', title: '時差調整プラン', desc: '出発前の就寝・起床時刻と、現地での光の浴び方' },
];

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto">

      {/* Origin Story */}
      <section className="pb-4">
        <div>
          <h1 className="mb-8 text-4xl font-bold leading-tight text-ink sm:text-5xl">
            遠征準備に、
            <br />
            もっといいものが必要だった。
          </h1>

          <div className="space-y-5 text-ink leading-relaxed">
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
      <hr className="my-12 border-line" />

      {/* What it does */}
      <section className="mb-16">
        <SectionHeading title="レース名を入力するだけで、9項目が1ページに。" />
        <p className="text-muted text-sm leading-relaxed mb-8">
          最新の現地情報を自動で検索・整理。
          一般旅行者向けの情報ではなく、アスリートが遠征で実際に失敗・困惑するポイントに絞って生成します。
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="border-t border-line pt-4"
            >
              <Icon name={f.icon} size={22} className="mb-2" />
              <p className="text-sm font-bold text-ink mb-1">{f.title}</p>
              <p className="text-sm text-muted leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        <h3 className="mt-10 text-lg font-bold text-ink mb-2">一覧の大会なら、渡航の基本も</h3>
        <p className="text-muted text-sm leading-relaxed mb-5">
          変わりにくく、間違えると困る情報は検索に任せず、検証済みのデータから計算して表示します。
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {EXTRAS.map((f) => (
            <div key={f.title} className="border-t border-line pt-4">
              <Icon name={f.icon} size={22} className="mb-2" />
              <p className="text-sm font-bold text-ink mb-1">{f.title}</p>
              <p className="text-sm text-muted leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Divider */}
      <hr className="mb-12 border-line" />

      {/* Tech stack */}
      <section className="mb-16">
        <SectionHeading title="使用技術" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {TECH_STACK.map((layer) => (
            <div key={layer.category}>
              <p className="text-xs text-muted font-bold mb-2">
                {layer.category}
              </p>
              <ul className="space-y-1.5">
                {layer.items.map((item) => (
                  <li
                    key={item}
                    className="text-sm text-ink flex items-center gap-1.5"
                  >
                    <span className="w-1 h-1 rounded-full bg-moss flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className={`${card} mt-8 p-5`}>
          <p className="text-xs text-muted font-bold mb-3">
            設計のポイント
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
              <li key={point} className="flex items-start gap-2.5 text-sm text-ink">
                <Icon name="check" size={16} className="mt-0.5 text-moss" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Divider */}
      <hr className="mb-12 border-line" />

      {/* Photo credits */}
      <section className="mb-12">
        <SectionHeading
          title="写真"
          description="Unsplashの無料ライセンスで使用しています。大会の横の写真は開催地の風景で、大会の様子を写したものではありません。"
        />
        <ul className="grid gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
          {allPhotos().map((photo) => (
            <li key={photo.page}>
              <a
                href={`https://unsplash.com/photos/${photo.page}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[32px] flex-wrap items-center gap-x-2 text-ink underline-offset-4 hover:underline"
              >
                {photo.place}
                <span className="text-muted">{photo.author}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* Links */}
      <section className="mb-16">
        <div className="flex flex-wrap gap-3">
          <Link
            href="/"
            className={button('primary')}
          >
            遠征プランを作る
          </Link>
        </div>
      </section>

    </div>
  );
}
