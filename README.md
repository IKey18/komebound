# KomeBound — 海外レース遠征プラン

[![Live](https://img.shields.io/badge/Live-komebound.vercel.app-a3e635?style=flat-square)](https://komebound.vercel.app)
[![CI](https://github.com/IKey18/komebound/actions/workflows/ci.yml/badge.svg)](https://github.com/IKey18/komebound/actions/workflows/ci.yml)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)

> 海外トライアスロン・マラソンの遠征準備を、レース名を入力するだけで1ページに集約する Webアプリ。

ビザ・移動・食事・天気・機材輸送・通貨・現地アプリまで、持久系アスリートが遠征で本当に必要な情報を Claude API + Web Search で生成。観光客向けの情報ではなく、IRONMAN を完走するためのインテルに特化。

**Live:** https://komebound.vercel.app  
**Brand:** 「Kome（米）」= 日本のカーボローディング × 「Bound」= レースへ向かう

**待たずに見るなら →** [サンプルプラン](https://komebound.vercel.app/sample)（実際の生成結果）・[IRONMAN Vietnam の大会ガイド](https://komebound.vercel.app/races/ironman-vietnam)

## 見どころ

1. **待ち時間を本物の進捗に変えた** — 約60秒の生成中、モデルが実際に走らせた検索と書き始めた項目を NDJSON でライブ表示する。→ [詳細](#待ち時間60秒を本物の進捗で見せるndjson-ストリーミング)
2. **AI に任せる情報と、任せない情報を分けた** — 時差や入国条件は間違えると致命的なので、生成させずに、手で管理しているデータと計算で出す。→ [詳細](#生成する情報と計算する情報を分ける)
3. **本番障害から直した** — 共有データの保存先が消えたとき、「URLが間違っている」と見える表示だった。障害と「存在しない」を区別し、自分のプランは端末から開けるようにした。→ [詳細](#キャッシュ戦略upstash-redis--filesystem-フォールバック)

| 入力 | 生成中（実際の検索と執筆をライブ表示） |
|---|---|
| ![ホーム](docs/screenshots/home.png) | ![生成中](docs/screenshots/progress.png) |
| **遠征プラン** | **渡航の基本（時差・入国・電源・通貨）** |
| ![遠征プラン](docs/screenshots/briefing.png) | ![渡航の基本](docs/screenshots/briefing-travel.png) |
| **大会ガイド** | **準備タイムライン + 時差調整プラン** |
| ![大会ガイド](docs/screenshots/race-guide.png) | ![時差調整](docs/screenshots/race-jetlag.png) |
| **サンプルプラン（生成せずに出力例を確認）** | **世界地図から大会を探す** |
| ![サンプル](docs/screenshots/home-sample.png) | ![世界地図](docs/screenshots/races-map.png) |

<sub>スクリーンショットは `npm run screenshots`（Playwright）で再生成できる。</sub>

---

## なぜ作ったか

自分が **IRONMAN Vietnam Danang** への遠征を計画したとき、準備の煩雑さに気づいた。

- ベトナム入国のビザ要否
- バイクをベトナム航空で運ぶ追加料金
- ダナンでカーボローディングできる店
- 現地で使える配車アプリ (Grab)

これらを、いくつもの別々のサイトを行き来しながら集めていた。
旅行系サービスは観光客向けで、アスリート視点の情報が抜けていた。「大手スーパーで補給食が買える」ではなく「Tesco が徒歩5分」、「追加料金がかかる」ではなく「この航空会社では自転車をいくらで、何kgまで預けられる」。**そういう粒度が1ページに揃っていなかった**。

だったら作ろうと思った。それが KomeBound の始まり。

---

## 機能

- 🛂 **9セクション統合プラン** — ビザ / フライト / 宿泊 / 食事 / 気候 / 機材輸送 / 通貨 / 注意事項 / 現地アプリ
- 📡 **ライブ進捗** — 待ち時間の約60秒、実際に走っている検索クエリと書き終えたセクションをリアルタイム表示
- 🏁 **387大会 Race Directory** — 世界のロードマラソン、IRONMAN Full / 70.3、Challenge Family、UTMB World Series、HYROX、南極や万里の長城などの特色ある大会。開催日・エントリー・参加条件は、確認日と出典つきで大会ページに表示
- 🧭 **渡航の基本** — 時差（開催時期の夏時間を反映）、成田からの距離と直行便換算時間、日本国籍での入国条件（公式リンク付き）、通貨、プラグ形状、緊急番号、通行方向、チップ。71の国・地域分を、出典と確認日つきのデータで保持
- 🗓 **準備タイムライン** — 宿・航空券・保険・入国手続き・機材・カーボローディングをレース日から逆算。大会日が分かれば実際の日付で表示し、次にやることを強調
- 🌙 **時差調整プラン** — 東回り/西回りを判定し、出発前3日間の就寝・起床時刻、現地での光の浴び方、レース当日に残るずれ（「6:00スタートは体感4:00」）まで提示
- 👀 **サンプルプラン** — 実際の出力例を生成なし（コストゼロ）で閲覧できる `/sample`
- ✅ **遠征チェックリスト** — 競技別の準備に、大会の必携装備と必要書類を加えて表示。ローカル永続化
- 📄 **PDF 出力** — 印刷用 CSS で綺麗な PDF をブラウザだけで生成
- 🔗 **Quick Links** — 開催地の地名でフライト・ホテルを検索。開催地が確かでないときは出さない
- 📱 **シェアバー** — X / LINE / クリップボード対応
- 🗂️ **履歴** — 直近5件のプランを再アクセス
- 🔗 **共有URL** — 生成したプランは URL で他の人も開ける（Upstash Redis に30日保存）
- 🗺️ **世界地図ビュー** — 全大会を地図上で探せる（Leaflet、ズーム・ピンチ対応）
- ⏳ **レースまでの日数と「次にやること」** / 📅 **カレンダー追加（.ics）**
- 🌐 **OGP動的生成** — トップと大会ごとのカード画像（大会名・時差・飛行時間・通貨）
- 📲 **Web App Manifest** — ホーム画面に追加できるアイコン・テーマカラー

---

## 開発の進め方

[Claude Code](https://claude.com/claude-code) を使って開発している。実装・テスト・ドキュメントの多くは AI と共同で書いたもので、該当するコミットには `Co-Authored-By` を残している。

自分が担ったのは、自分の遠征から出てきた課題の設定、何を作るかと優先順位、そして出来たものを使って確かめること。開発では次の条件を置いた。

- **実装したら毎回、実際のアプリで動作を確認してから終える** — テストが通るだけでは完了にしない
- **費用を抑える** — テストと CI では生成 API を呼ばず、結果は30日使い回す。1日と1か月の生成件数に上限を置く
- **利用者の画面に技術名を並べない** — 「AI」や API 名ではなく、遠征準備の言葉で書く

---

## アーキテクチャ

```mermaid
flowchart TB
    User([User]) -->|入力| Form[InputForm with Autocomplete]
    Form -->|POST| API[/api/generate<br/>validate + sanitize/]

    API -->|SHA-256 key| Cache{(Upstash Redis<br/>TTL 30 days)}
    Cache -->|HIT, 0 token cost| Result
    Cache -->|MISS| Limit{Spending limits<br/>same plan running? / IP / day / month / concurrent}
    Limit -->|already being made: wait| Cache
    Limit -->|booked| Claude

    Claude[Claude Haiku 5.5 streaming<br/>+ web_search<br/>pause_turn resume] -->|text| Parse[Extract + validate JSON<br/>http-only URLs, enums]
    Claude -.->|searches / sections| Progress
    Parse -->|raceMeta + 9 sections| API
    API -->|write| Cache
    API -->|NDJSON stream| Progress[LoadingScreen<br/>live research + section grid]
    Progress -->|done| Result[BriefingReport<br/>phase-grouped UI]

    Result --> Share[ShareBar<br/>X / LINE / PDF]

    Directory[Race Directory<br/>SSG 389 race pages] -.->|prefill| Form
    Directory --> Detail[/races/slug<br/>SSG + per-race OG image/]
    Detail --> Form

    Static[(Static travel data<br/>countries / time zones / coords)] --> Travel[Travel model<br/>DST-aware offset, distance,<br/>jet lag, prep timeline]
    Travel --> Detail
    Travel --> Result

    classDef ai fill:#1e3a5f,stroke:#67e8f9,color:#fff
    classDef cache fill:#3a2d1e,stroke:#bef264,color:#fff
    classDef user fill:#1a3a1a,stroke:#a3e635,color:#fff
    class Claude ai
    class Cache,Static cache
    class User,Form,Result user
```

---

## 技術スタック

| Layer | Tech |
|---|---|
| Frontend | Next.js 15 (App Router) / React 19 / TypeScript (strict) / Tailwind CSS |
| Intelligence | Anthropic Claude Haiku 5.5 / Web Search Tool / Prompt Caching |
| Backend | Next.js Route Handlers / Upstash Redis (cache + rate limit) |
| Rendering | SSG (389 race pages + sample plan) + Dynamic API + Client state |
| Map / Image | Leaflet (react-leaflet) / next/og dynamic OG image (Edge runtime) |
| Quality | Vitest (345 unit) / Playwright (126 E2E, desktop + mobile) / axe-core (WCAG 2.2 AA) / ESLint 9 / GitHub Actions CI |
| Infra | Vercel / Vercel Analytics |

---

## 技術選定の判断

### なぜ Claude Haiku（Sonnet / Opus ではなく）

- **用途に合う**: 調べた内容を9セクションの構造化日本語にまとめる作業で、深い推論は要らない
- **コスト**: 初版は Sonnet 4.6 → Haiku 4.5 に下げて約1/5。その後 **Haiku 5.5**（トークン単価が 4.5 の1/10）に移行
- **実際の費用構造**: トークン代より Web 検索料（1回最大5検索）が大半 → `max_uses: 5` で上限を固定
- **移行時に対応した破壊的変更**: Haiku 5.5 は思考（adaptive thinking）がデフォルトONで `max_tokens` を消費するため 6000 → 16000 に（のちに、長い大会のプランが超えたため 24000 に）。`effort` を明示
- **気づき**: Haiku 4.5 は最小キャッシュ長が 4096 トークンで、このシステムプロンプトでは prompt caching が実は効いていなかった（5.5 で 512 に下がり有効に）

### キャッシュ戦略：Upstash Redis + filesystem フォールバック

- **理由**: 大会情報は **数ヶ月単位で変化しない** → TTL 30 日で十分
- **キー**: `SHA-256(版×レース×出発×競技×パスポート)`。プロンプトや規則の誤りを直したら版（`PLAN_VERSION`）を上げ、古い誤りを使い回さない。以前の共有URLはそのまま開ける
- **共有URLのIDはキーと別**: 以前はキーの先頭16桁をIDに使っていたため、条件が分かれば他人のプランのURLを計算できた。今は128ビットの乱数で、条件との対応はサーバーだけが持つ
- **出発予定日はキーにも保存内容にも入れない**: プランは同じ条件の人が共用するので、誰かの日付が混ざると別の人に見えてしまう（実際にそうなっていた）。プロンプトにも渡さず、画面側で大会日と突き合わせる
- **多層バックエンド**:
  1. **Upstash Redis** が `UPSTASH_REDIS_REST_URL` + `_TOKEN` env で利用可能なら最優先 → **共有URLが本当に動く**
  2. ローカル開発時は `.cache/briefings/` ファイルシステム（restart 後も持続）
  3. Vercel で Redis が未設定なら、新しいプランは作らない（件数を数えられず、費用を抑えられないため）
- **コスト**: Upstash 無料枠 10,000 req/day で個人プロダクトには十分
- **保存先が落ちたとき**（本番で実際に起きた: Upstash 側でデータベースが削除され、DNS から消えた）:
  - 共有URLは「見つかりません」ではなく **「一時的に開けません」**（API は 404 と 503 を区別。読み取り失敗を「無い」と同じに扱うと、障害がユーザーには「URLが間違っている」に見える）
  - 自分が最近開いたプラン（最大5件）はブラウザの localStorage に本体ごと残すので、**サーバーに聞かずに開ける**
  - Vercel Cron が毎日 `/api/health` を叩き、Redis に ping。止まっていればログに `cache ping failed` が1日以内に出る

### 生成費用の上限

公開している無料のサイトなので、使われ過ぎても費用が決まった範囲に収まるようにしている。仕様と設定は [docs/COST_CONTROL.md](./docs/COST_CONTROL.md)。

- **数えてから作る**: 1日30件・1か月300件・同時3件（環境変数で変更できる）。生成の前に枠を予約するので、同時に何件来ても超えない
- **同じ条件は1回だけ**: 作成中に同じ条件の依頼が来たら、2件目は作らずに、完成を待って同じプランを返す
- **数えられないときは作らない**: Redis が落ちている間は、作っても保存も再利用もできない。リクエストのたびに課金されて捨てられるので、新規作成だけを止める（保存済みのブラウザの控え、サンプル、大会ガイドは見られる）
- **気づき**: `@upstash/ratelimit` は、Redis の応答が5秒を超えると**通す**のが既定値だった。費用を守る用途では逆なので外した
- **記録**: 日ごと・月ごとの件数、トークン数、検索回数、費用を Redis に残す。大会名やIPアドレスは残さない

### 品質の評価

プロンプトやモデルを変えたとき、良くなったのかを測る仕組みを用意した。定義と使い方は [docs/EVALUATION.md](./docs/EVALUATION.md)。

- **12ケース**: 日程や会場が変わった大会、資格やライセンスが要る大会、国籍だけが違う組、終了した大会、実在しない大会など。正解は公式サイトと公的機関で確かめ、根拠のURL・確認日・期限を付けた
- **期限の過ぎた正解では採点しない**: 日程が変わったあとに、正しいプランを誤りと判定しないため
- **生成AIに採点させない**: 機械が判定できることと、人が確かめることを分けた。人が見ていない項目は「未確認」と出る
- **有料の実行は別コマンド**: CI では必ず失敗する。件数と見込み額を表示し、`ok` を付けるまで生成しない

### なぜ SSG（開催終了の2大会を含む389ページ）

- **SEO**: 各大会で個別の indexable URL & OG metadata
- **速度**: 静的HTML→1st Paint 即座
- **コスト**: ビルド時に1回生成、リクエスト時の計算ゼロ

### なぜ 9セクション構造化 JSON 出力

- **理由**: 自由テキスト出力だと UI に落とし込めない、可変
- **実装**: プロンプトで JSON の形を指示 → 出力テキストから `sections` を持つ最初の JSON を括弧追跡で抽出 → 型・enum・日付・URL を検証して正規化（`lib/briefing-parse.ts`）
- **失敗対策**:
  - web_search が `<cite>` タグを挿入してくる → 自動 strip
  - 検索が長い回は `stop_reason: pause_turn` で止まる → 出力を積み直して再開（最大3回）
  - `refusal` / `max_tokens` は型付きエラーにして、壊れた結果をキャッシュしない
  - 一部セクションが欠けても画面は落とさず「取得できませんでした」で埋める
- **なぜ Structured Outputs を使わないか**: Web 検索の引用（citations）と JSON 出力形式は併用できないため、検証は自前で行う

### 待ち時間60秒を「本物の進捗」で見せる（NDJSON ストリーミング）

以前の生成画面は経過時間で進むだけの擬似プログレスバーだった。今はサーバーが Claude の
ストリーミング API を使い、実際に起きたことだけを送る：

- `server_tool_use` ブロック → **モデルが実行した検索クエリ**
- `web_search_tool_result` → **取得した情報源の件数**
- テキスト差分の中に `"visa": {` などのキーが現れた瞬間 → **そのセクションの執筆開始**
  （`SectionTracker` が差分の境界をまたいだキーも検出）

画面は Researching → Organizing（検索が止まって整理中）→ Writing の3段階と、9項目のグリッドで表示する。

- **なぜ SSE ではなく NDJSON か**：入力を POST body で送りたい（EventSource は GET のみ）。`fetch` + `ReadableStream` で1行1イベントを読むだけで済み、依存も不要
- **キャッシュヒットは従来どおり JSON**：クライアントは `Content-Type` で分岐。即時表示の経路を複雑にしない
- **15秒ごとの heartbeat**：プロキシのアイドルタイムアウト対策
- **途中で切断されても生成は完走してキャッシュされる**：同条件で再試行すれば即時表示
- **ストリーム途中のエラー**：SDK は HTTP ステータスなしの `APIError`（`type: overloaded_error`）を投げるため、ステータスと `type` の両方で判定（`lib/api-errors.ts`）

### 生成する情報と、計算する情報を分ける

遠征プランの9項目は、新しく作るたびに Web 検索で調べるが、**時差・距離・入国条件・電源・通貨は生成させない**。

- **理由**: これらは数年単位でしか変わらず、間違えると致命的（時差を1時間間違えるとスタートに遅れる）。毎回モデルに調べさせるのはトークンの無駄で、答えも揺れる
- **時差**: `Intl.DateTimeFormat` の `longOffset` で、レース当日（未定なら開催月の15日）の UTC オフセットを取る → 夏時間が自動で反映される。米国・豪州のように複数タイムゾーンを持つ国は大会ごとに IANA ゾーンを上書き（`lib/travel.ts`）
- **時差ボケの向き**: 日本から東へ飛ぶ（米大陸・ハワイ・豪東部・NZ）と体内時計を前倒し、西へ飛ぶ（欧州・アフリカ・東南アジア）と後ろ倒し。経度で判定し、12時間を超えるずれは逆回りに換算
- **時差調整プラン**: 出発前に1日1時間ずつ最大3時間動かし、現地では1日約1時間順応する、という一般的な目安から当日の残りずれを計算。医療的な助言ではない旨を画面に明記
- **入国条件**: 国籍ごとの条件を、出典・確認日・有効期間つきで保持する（`data/travel/`）。確認期限を過ぎたら「要再確認」に変わる。準備タイムラインの「30日前」にそのまま入る
- **食い違いの扱い**（`lib/race-check.ts`）: 検索で見つかった開催地・開催月を大会データと突き合わせる。違うときはどちらも正しいとは決めつけず、画面で知らせ、開催地に依存する情報（時差・移動時間・ホテル検索）を出さない
- **日付はコードで確かめる**（`lib/day.ts`）: 実在しない日、過ぎた開催日は次回の開催日として扱わない。曜日はモデルに書かせず計算する。大会公式のページで読んだ日付でなければ「公式サイトで要確認」と添える
- **結果**: 一覧にある大会では、生成結果（検索した情報）と静的データ（手で管理している基本情報）が1ページに並ぶ。どちらも単体テストで固定（夏時間の切り替え、日付変更線、全大会に国データと国旗があること）

### テスト戦略

| 層 | ツール | 何を保証するか |
|---|---|---|
| ロジック | Vitest 345件 | JSON 抽出・検証、日付の検証と曜日、検索結果と大会データの突き合わせ、URL 無害化、生成ループ（偽クライアントで pause_turn / refusal / ストリーム進捗）、NDJSON 読み取り（チャンク境界・マルチバイト分割）、エラーの公開メッセージ化、時差（夏時間）・距離・時差調整プラン・準備タイムライン、保存先障害の判別・端末内のプラン保存、配色のコントラスト |
| E2E | Playwright 126件（デスクトップ + Pixel 7） | 本番ビルドに対して、入力 → ライブ進捗 → 結果ページの全フロー、ストリーム中エラー、レート制限、`javascript:` URL が描画されないこと、大会一覧・地図、サンプルページ、メタデータ（manifest・アイコン・OG 画像）、全ページで横スクロールが出ないこと、**サーバーと別タイムゾーンのブラウザでハイドレーションエラーが出ないこと** |
| アクセシビリティ | axe-core | 全ページ + 生成中画面で WCAG 2.2 AA の serious / critical 違反ゼロ |

生成 API はブラウザ内でスタブするので、**CI は API キー不要・コストゼロ**。
E2E を入れた時点で、カードから大会詳細ページへのリンク欠落、低コントラストの文字（/races だけで88箇所）、
ボタンのアクセシブルネーム不一致などが見つかり、修正した。

## セキュリティ

公開エンドポイントが API 料金を使い、AI の出力をそのまま画面に出す構成なので、次の点を設計で塞いでいる。

| リスク | 対策 |
|---|---|
| AI 出力に `javascript:` URL が混ざる（プロンプトインジェクション → 共有URL経由の保存型XSS） | 出典・公式サイトの URL は http(s) のみ通す。生成時とレンダリング時の二重チェック（`lib/safe-url.ts`） |
| 第三者が大量生成して API 料金を燃やす | アプリ全体の日・月・同時の上限と、IP 単位の制限（5件/時）。Redis が使えない間は新規作成を止める。最後の歯止めは Anthropic の利用上限 |
| 他人のプランを見られる | ID は128ビットの乱数で、条件からは計算できない。一覧はどこにも無い。30日で自動的に消える。検索エンジンには載せないよう伝える（これはアクセス制御ではない）。URL を知っている人は開けることを FAQ に明記 |
| 画面の埋め込み・MIME の誤認・URL の漏れ | `frame-ancestors 'none'`、`nosniff`、`Referrer-Policy`、`Permissions-Policy` を全応答に付ける（`next.config.mjs`） |
| 入力欄からの指示注入 | 入力を区切り文字除去・120字上限でサニタイズし、プロンプト上で「データであり指示ではない」と明示 |
| 共有 URL の ID 経由のパストラバーサル | ID は決まった桁数の16進だけを受け付け、それ以外はストレージに触れない |
| API キー漏洩 | キーはサーバー側の環境変数のみ。`.env.local` は gitignore、履歴にも含まれていないことを確認済み |

### なぜ Edge runtime で OGP 生成

- **理由**: 静的画像だと全ページ同じになる。大会ページはシェアされた時点で時差や飛行時間まで伝わるカードにしたい
- **実装**: `app/opengraph-image.tsx`（トップ）と `app/races/[slug]/opengraph-image.tsx`（大会別）で `next/og` ImageResponse。大会別は `lib/travel.ts` の計算結果をそのまま描画
- **国旗**: 画面では絵文字の国旗が Windows で「DE」のような2文字になるため、`country-flag-icons`（MIT）から必要な26枚だけ SVG を `public/flags` にコピー（`npm run flags`）
- **書体**: 大会名とロゴの Barlow Condensed は、使う文字だけを Google Fonts から取得する。3秒で届かなければ標準の書体で描画する

### プリレンダーとハイドレーション

`/sample` は実際の生成結果をビルド時に静的 HTML にしている。サーバー（Vercel は UTC）とブラウザ（日本時間）で
「作成日時」や「レースまで何日」が食い違うとハイドレーションエラーになるため、作成日時は `Asia/Tokyo` 固定で整形し、
現在時刻に依存する表示（レースまでの日数、準備タイムラインの「次にやること」）はマウント後に計算する。
E2E ではブラウザを `America/New_York` にして、この不一致が起きないことを確認している。

---

## ローカル起動

```bash
cp .env.example .env.local
# 認証: `ant auth login`（ブラウザでサインイン）または .env.local に ANTHROPIC_API_KEY
# UPSTASH_* は任意。未設定ならローカルのファイルに保存し、件数の上限はそのプロセスの中で数える

npm install
npm run dev      # http://localhost:3000
npm test         # 単体テスト（ネットワーク・API 不要）

npx playwright install chromium   # 初回のみ
npm run build && npm run test:e2e # E2E + アクセシビリティ（API 不要）
npm run screenshots               # README 用スクリーンショットを再生成

npm run eval                      # 品質評価のケースと結果の一覧（無料）。有料の実行は docs/EVALUATION.md
npm run races                     # 大会データの検査・取込・見直し（無料）。書き方は docs/RACE_DATA_SPEC.md
```

---

## ディレクトリ構成

```
app/
  page.tsx                  # ホーム（入力・使い方・サンプル・直近の大会・FAQ）
  sample/page.tsx           # サンプルプラン（実際の出力をプリレンダー）
  about/page.tsx            # 開発ストーリー + 技術詳細
  races/page.tsx            # レースディレクトリ（検索・フィルタ・地図）
  races/[slug]/page.tsx     # 大会ガイド（渡航の基本・準備タイムライン・時差調整）
  races/[slug]/opengraph-image.tsx # 大会別 OG 画像
  briefing/[id]/page.tsx    # 生成結果
  api/generate/             # POST: 遠征プラン生成
  api/briefing/[id]/        # GET: ID指定で取得（共有URL対応）
  api/health/               # GET: ヘルスチェック（Vercel Cron で毎日実行）
  opengraph-image.tsx       # 動的OGP画像生成 (Edge runtime)
  icon.tsx / apple-icon.tsx / manifest.ts # アプリアイコン・Web App Manifest
  sitemap.ts / robots.ts    # SEO

components/
  InputForm.tsx             # 入力 + オートコンプリート
  RaceRow.tsx               # ディレクトリの1行
  RaceList.tsx              # フィルタ + 検索
  BriefingReport.tsx        # 結果ページ（概要・準備・渡航・現地）
  BriefingClient.tsx        # 結果ページ クライアント側ロジック
  PlanSection.tsx           # プランの1項目（本文・未確認の印・出典）
  PlanNav.tsx               # 目次（PC は左、スマホは固定タブ + シート）
  NextStep.tsx              # 次にやること
  CriticalInfo.tsx          # 優先して確認すること（法律・規則 / 推奨 / 未確認）
  SourceChips.tsx           # 出典リンク（URL 検証済みのみ表示。公的機関・大会公式を区別）
  AppList.tsx               # 現地アプリの一覧
  WorldMap.tsx              # 世界地図（Leaflet を client のみで遅延読み込み）
  Checklist.tsx             # スポーツ別チェックリスト
  ShareBar.tsx              # シェア + PDF
  QuickLinks.tsx            # アフィリ動線
  RecentPlans.tsx           # 履歴
  LoadingScreen.tsx         # 生成中UI（実際の検索・執筆進捗を表示）
  TravelEssentials.tsx      # 渡航の基本（時差・距離・入国・電源・通貨…）
  PrepTimeline.tsx          # レース日から逆算した準備（日付つき・次の項目を強調）
  JetLagPlan.tsx            # 時差調整プラン
  Flag.tsx                  # SVG 国旗

lib/
  claude.ts                 # Claude 呼び出し（ストリーミング・pause_turn 再開・停止理由の処理）
  generate-events.ts        # 進捗イベント型・SectionTracker・進捗率・NDJSON リーダー
  generate-client.ts        # クライアント側: JSON / NDJSON の両方を処理
  api-errors.ts             # エラー → 利用者向けメッセージ（内部情報を出さない）
  prompts.ts                # プロンプト定義 + 競技別指示
  briefing-parse.ts         # モデル出力の JSON 抽出・検証・正規化
  briefing-input.ts         # リクエスト入力の検証・サニタイズ
  safe-url.ts               # http(s) 以外の URL を落とす
  cache.ts                  # プランの保存（乱数のID）と、条件からの検索
  generation-limits.ts      # 生成の上限（環境変数）
  generation-budget.ts      # 枠の予約・重複の防止・費用の記録
  generation-cost.ts        # 料金表と費用の計算
  rate-limit.ts             # IP 単位の制限
  redis.ts                  # Upstash クライアント（キャッシュと共用）
  races.ts                  # 大会一覧（data/race-index.json を読む）
  race-data/                # 大会データの型・確かさ・鮮度・次の開催年の判定
  countries.ts              # 国ごとの短い一覧（data/travel-index.json を読むだけ）
  travel-data/              # 渡航情報の型・国籍と日付の判定・生成への受け渡し
  travel.ts                 # 時差（夏時間対応）・距離・時差ボケの向き・現地入り日数
  prep-timeline.ts          # 準備タイムライン
  race-check.ts             # 検索結果と大会データの突き合わせ・公式リンクの選び方
  day.ts                    # 日付の検証と曜日の計算
  co2.ts                    # CO2カートリッジの案内（国・航空会社で違う規則と出典）
  plan-view.ts              # プランの読み方（未確認の検出・出典の分類・次にやること）
  checklist.ts              # チェック項目と、ブラウザへの保存
  jetlag-plan.ts            # 時差調整プラン
  sample.ts / text.ts       # サンプルプラン / 本文の要約行
  types.ts                  # 型定義
  url.ts                    # BASE URL ヘルパー
  *.test.ts                 # Vitest（生成ループは偽クライアントで検証）

e2e/
  generate.spec.ts          # 生成フロー・ライブ進捗・エラー・XSS 防御
  pages.spec.ts             # 各ページ + axe アクセシビリティ
  screenshots.spec.ts       # README 用スクリーンショット

eval/                       # 品質の評価（ケース・指標・採点・比較・ベースライン）

race-tools/                 # 大会データの検査・取込・見直し・リンク確認（npm run races）

data/
  races/<id>.json           # 大会データの正本。1大会1ファイル。出典と確認日、開催年ごとの情報つき
  race-index.json           # 画面用の一覧（race-photos.json とともに自動生成）
  sample-briefing.json      # 実際の生成結果（Gold Coast Marathon）: /sample と E2E で共用
  country-iso.json          # 国名 → ISO コード（国旗）
```

---

## Limitations & Future Work

完成度を上げるために、自覚している課題と次のステップ：

### Known Limitations
- **生成に約60秒かかる**：Web 検索を含むため。待ち時間は実際の進捗をストリーミング表示して緩和
- **生成内容の正確性**：AI の要約なので誤りがあり得る。出典リンクと「公式で要確認」の明示で補っている
- **公式ページを読めていない**：[12ケースの評価](./eval/baselines/2026-12-22-phase7e1-all/report.md)では、正解と違う記述は0件。大会データベースの記録を渡すようにしてから、開催日は12件すべて正しくなった（以前は「不明」が3件）。出場資格などの参加条件は、文章に書き漏れても消えないよう、記録から画面に直接出している。記録で未確認の条件は、画面に「未確認」と出して公式サイトで確かめてもらい、モデルに検索で補わせない（補わせた評価で、別の大会の規約が混ざったため）。一覧に無い大会は検索だけが頼りで、ビザの出典も民間サイトがほとんど
- **機械の採点には限界がある**：金額や所要時間の正しさ、出典と本文の一致は、人が確かめる必要がある
- **多言語化**：日本語のみ
- **Race Directory**：387大会。IRONMAN 70.3 などは公式サイトが自動での閲覧を断っているため、日程は第三者の情報（画面では「要再確認」）。人が確かめる項目は docs/RACE_HAND_CHECKS.md
- **大会情報の鮮度**：開催月・開催地・公式リンクは2026年12月18日に公式サイトと照合した。移転や日程変更の検知は手動
- **静的な国情報の鮮度**：入国条件などの変更の検知は手動。`npm run travel review` が確認し直す項目を出す（画面に確認日と出典を表示）
- **時差調整プランは一般的な目安**：個人差（クロノタイプ・フライト時刻）は考慮していない

### Future Work
- [x] ストリーミング表示で 60秒の待ち時間 UX を改善（v0.3.0）
- [x] E2E + アクセシビリティテスト（v0.3.0）
- [x] 生成品質の評価セット（12ケース。`npm run eval`）
- [x] 現在のプロンプトで全ケースのベースラインを取る
- [ ] 公式ページの情報を使い、「不明」と出場資格の書き漏れを減らす
- [x] レースごとの動的 OGP 画像（v0.4.0）
- [x] 主要マラソン・ウルトラ追加（Sydney, Valencia, Comrades, Western States 等、v0.4.0）
- [x] 時差・入国・準備タイムラインを静的データで提供（v0.4.0）
- [ ] フライト時刻を入れた時差調整（出発・到着時刻から機内で寝るべき時間を出す）
- [ ] Race Directory への投稿フォーム（手動承認）
- [ ] オフラインでもプラン閲覧（Service Worker。manifest とアイコンは v0.4.0 で対応）
- [ ] 英語版（海外アスリート向け）

---

## License

[MIT](./LICENSE)

生成された情報は参考情報であり、ビザ等の重要事項は必ず公式機関でご確認ください。
