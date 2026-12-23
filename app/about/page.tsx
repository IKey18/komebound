import type { Metadata } from 'next';
import Link from 'next/link';
import SectionHeading from '@/components/SectionHeading';
import { button, card } from '@/components/ui/styles';
import { allPhotos } from '@/lib/photos';

export const metadata: Metadata = {
  title: 'このサービスについて — KomeBound',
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

const FEATURES = [
  { title: 'ビザ・入国', desc: '国籍ごとの要否と申請方法、サプリの持ち込み規制' },
  { title: 'フライト・空港移動', desc: '経路と所要時間、バイクを預けるときの条件' },
  { title: '宿泊エリア', desc: 'スタート地点への行きやすさ、キッチンや荷物預かりの有無' },
  { title: 'レース前後の食事', desc: 'カーボローディングに使える店と食材、避けたい食べ物' },
  { title: '気候・天候', desc: '開催時期の気温と湿度、暑さ・寒さへの備え' },
  { title: '機材輸送', desc: '種目ごとの梱包と、航空会社の規定' },
  { title: '通貨・決済', desc: 'カードが使える場面と、現金が必要な場面' },
  { title: '注意事項', desc: '持ち込みが禁止されている物、治安、衛生' },
  { title: '現地アプリ', desc: '配車・地図・翻訳・決済' },
];

const EXTRAS = [
  { title: '時差と現地入り', desc: 'レース当日の夏時間を反映した時差と、到着日の目安' },
  { title: '準備タイムライン', desc: '宿・航空券・保険・入国手続き・機材を、大会日から逆算' },
  { title: '時差調整', desc: '出発前の就寝・起床時刻と、現地での光の浴び方' },
  { title: '2大会の比較', desc: '開催日、移動、入国、参加条件を、確認した日と出典つきで並べて表示' },
  { title: '危険情報', desc: '外務省の危険レベルを開催地ごとに確認。レベル2以上の開催地ではプランを作らない' },
];

/** Topic and explanation side by side, as a table without the table. */
function Topics({ items }: { items: { title: string; desc: string }[] }) {
  return (
    <dl className="border-b border-line">
      {items.map((item) => (
        <div key={item.title} className="border-t border-line py-3 sm:grid sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-6">
          <dt className="text-base font-bold text-ink">{item.title}</dt>
          <dd className="text-sm leading-relaxed text-muted sm:pt-0.5">{item.desc}</dd>
        </div>
      ))}
    </dl>
  );
}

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
              海外のトライアスロン遠征を計画したとき、準備の手間の多さに気づきました。ビザの要否、バイクを飛行機に預けるときの追加料金、レース前日に炭水化物をとれる店、現地で使える配車アプリ。どれも別のサイトで調べる必要がありました。
            </p>
            <p>
              旅行サービスの多くは観光客向けです。バイクの預け方や、サプリを持ち込めるかどうかのように、競技者が知りたいことは別に探すことになります。それを1ページにまとめたくて、KomeBoundを作りました。
            </p>
          </div>
        </div>
      </section>

      {/* Divider */}
      <hr className="my-12 border-line" />

      {/* What it does */}
      <section className="mb-16">
        <SectionHeading
          title="大会名から、9項目を1ページに"
          description="ウェブを検索し、遠征する競技者に必要な点に絞ってまとめます。同じ条件のプランは最長30日間再利用します。内容は参考情報です。"
        />
        <Topics items={FEATURES} />

        <h3 className="mb-2 mt-10 text-lg font-bold text-ink">一覧にある大会では、渡航の基本も</h3>
        <p className="mb-5 text-sm leading-relaxed text-muted">
          時差や入国条件のように間違えると困る情報は、検索結果ではなく、あらかじめ用意したデータから、確認した日と出典をつけて表示します。
        </p>
        <Topics items={EXTRAS} />
      </section>

      {/* Divider */}
      <hr className="mb-12 border-line" />

      {/* Tech stack */}
      <section className="mb-16">
        <SectionHeading title="使用技術" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {TECH_STACK.map((layer) => (
            <div key={layer.category}>
              <h3 className="mb-2 text-sm font-bold text-ink">{layer.category}</h3>
              <ul className="space-y-1.5">
                {layer.items.map((item) => (
                  <li
                    key={item}
                    className="text-sm text-muted"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className={`${card} mt-8 p-5`}>
          <h3 className="mb-3 text-base font-bold text-ink">設計のポイント</h3>
          <ul className="space-y-2.5">
            {[
              '間違えると困る事実（入国条件・開催日・参加条件）は生成させず、出典・確認日・状態つきの記録から表示。期限を過ぎた記録は自動で「要再確認」に変わる',
              '正解を公式サイトで確かめた12ケースで生成結果を採点し、指示文やモデルを変える前後で比べる',
              'ウェブ検索と構造化JSONの生成を組み合わせ、9項目を1回のリクエストで作成',
              '生成中は、実際の検索語と作成中の項目をストリーミングで表示',
              'モデル出力を検証・正規化してから保存。実在しない日付や過ぎた開催日は通さず、曜日は計算する。出典URLは http(s) のみ通す',
              '検索結果と大会データの開催地・開催月を突き合わせ、食い違うときは画面で知らせ、予約の検索リンクを出さない',
              '同じ条件のプランはUpstash Redisから再利用し、同時に依頼が来ても生成は1回だけ。共有URLのIDは推測できない乱数',
              '新しく生成するときだけ、1日・1か月・同時・IP単位の上限を確認。保存先に障害があれば生成を止め、API費用を保護',
              'generateStaticParamsによる全レースページのSSGとsitemap.ts自動生成でSEO対応。大会ごとにOG画像も生成',
              '時差・入国条件・電源などは生成させず静的データから計算。Intl APIで開催日の夏時間を反映し、単体テストで固定',
              'プリレンダーしたページは、サーバー（UTC）と閲覧者のタイムゾーンが違ってもハイドレーションが崩れないよう設計',
              'Playwright E2E（デスクトップ + モバイル）とaxeのアクセシビリティ検査をCIで実行。生成APIは代わりの応答に差し替え、費用をかけない',
            ].map((point) => (
              <li key={point} className="border-t border-line pt-2.5 text-sm leading-relaxed text-ink">
                {point}
              </li>
            ))}
          </ul>
        </div>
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
          <Link href="/sample" className={button('secondary')}>
            サンプルを見る
          </Link>
          <a href="https://github.com/IKey18/komebound" target="_blank" rel="noopener noreferrer" className={button('secondary')}>
            ソースコード（GitHub）
          </a>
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

    </div>
  );
}
