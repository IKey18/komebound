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

| 入力 | 生成中（実際の検索と執筆をライブ表示） |
|---|---|
| ![ホーム](docs/screenshots/home.png) | ![生成中](docs/screenshots/progress.png) |
| **遠征プラン** | **世界地図から大会を探す** |
| ![遠征プラン](docs/screenshots/briefing.png) | ![世界地図](docs/screenshots/races-map.png) |

<sub>スクリーンショットは `npm run screenshots`（Playwright）で再生成できる。</sub>

---

## なぜ作ったか

自分が **IRONMAN Vietnam Danang** への遠征を計画したとき、準備の煩雑さに気づいた。

- ベトナム入国のビザ要否
- バイクをベトナム航空で運ぶ追加料金
- ダナンでカーボローディングできる店
- 現地で使える配車アプリ (Grab)

これらを別々のサイトで集めるのに **6時間で12サイト** を行き来していた。
旅行系サービスは観光客向けで、アスリート視点の情報が抜けていた。「大手スーパーで補給食が買える」ではなく「Tesco が徒歩5分」、「追加料金がかかる」ではなく「JAL でバイク輸送は ¥20,000 前後」。**そういう粒度が1ページに揃っていなかった**。

だったら作ろうと思った。それが KomeBound の始まり。

---

## 機能

- 🛂 **9セクション統合プラン** — ビザ / フライト / 宿泊 / 食事 / 気候 / 機材輸送 / 通貨 / 注意事項 / 現地アプリ
- 📡 **ライブ進捗** — 待ち時間の約60秒、実際に走っている検索クエリと書き終えたセクションをリアルタイム表示
- 🏁 **44大会 Race Directory** — IRONMAN Full Distance 全大会、World Marathon Majors、UTMB、HYROX
- ✅ **遠征チェックリスト** — スポーツ別 45項目以上、ローカル永続化
- 📄 **PDF 出力** — 印刷用 CSS で綺麗な PDF をブラウザだけで生成
- 🔗 **Quick Links** — フライト・ホテル・eSIM 検索を1クリック導線
- 📱 **シェアバー** — X / LINE / クリップボード対応
- 🗂️ **履歴** — 直近5件のプランを再アクセス
- 🔗 **共有URL** — 生成したプランは URL で他の人も開ける（Upstash Redis に30日保存）
- 🗺️ **世界地図ビュー** — 44大会を地図上で探せる（Leaflet、ズーム・ピンチ対応）
- ⏳ **レース日カウントダウン** / 📅 **カレンダー追加（.ics）**
- 🌐 **OGP動的生成** — シェア時のカード画像

---

## アーキテクチャ

```mermaid
flowchart TB
    User([User]) -->|入力| Form[InputForm with Autocomplete]
    Form -->|POST| API[/api/generate<br/>validate + sanitize/]

    API -->|SHA-256 key| Cache{(Upstash Redis<br/>TTL 30 days)}
    Cache -->|HIT, 0 token cost| Result
    Cache -->|MISS| Limit[Rate limit<br/>5 / IP / hour]
    Limit --> Claude

    Claude[Claude Haiku 5.5 streaming<br/>+ web_search<br/>pause_turn resume] -->|text| Parse[Extract + validate JSON<br/>http-only URLs, enums]
    Claude -.->|searches / sections| Progress
    Parse -->|raceMeta + 9 sections| API
    API -->|write| Cache
    API -->|NDJSON stream| Progress[LoadingScreen<br/>live research + section grid]
    Progress -->|done| Result[BriefingReport<br/>phase-grouped UI]

    Result --> Share[ShareBar<br/>X / LINE / PDF]

    Directory[Race Directory<br/>SSG 44 races] -.->|prefill| Form
    Directory --> Detail[/races/slug<br/>SSG + OG metadata/]
    Detail --> Form

    classDef ai fill:#1e3a5f,stroke:#67e8f9,color:#fff
    classDef cache fill:#3a2d1e,stroke:#bef264,color:#fff
    classDef user fill:#1a3a1a,stroke:#a3e635,color:#fff
    class Claude ai
    class Cache cache
    class User,Form,Result user
```

---

## 技術スタック

| Layer | Tech |
|---|---|
| Frontend | Next.js 15 (App Router) / React 19 / TypeScript (strict) / Tailwind CSS |
| Intelligence | Anthropic Claude Haiku 5.5 / Web Search Tool / Prompt Caching |
| Backend | Next.js Route Handlers / Upstash Redis (cache + rate limit) |
| Rendering | SSG (44 race pages) + Dynamic API + Client state |
| Map / Image | Leaflet (react-leaflet) / next/og dynamic OG image (Edge runtime) |
| Quality | Vitest (99 unit) / Playwright (34 E2E, desktop + mobile) / axe-core (WCAG 2.1 AA) / ESLint 9 / GitHub Actions CI |
| Infra | Vercel / Vercel Analytics |

---

## 技術選定の判断

### なぜ Claude Haiku（Sonnet / Opus ではなく）

- **用途に合う**: 調べた内容を9セクションの構造化日本語にまとめる作業で、深い推論は要らない
- **コスト**: 初版は Sonnet 4.6 → Haiku 4.5 に下げて約1/5。その後 **Haiku 5.5**（トークン単価が 4.5 の1/10）に移行
- **実際の費用構造**: トークン代より Web 検索料（1回最大5検索）が大半 → `max_uses: 5` で上限を固定
- **移行時に対応した破壊的変更**: Haiku 5.5 は思考（adaptive thinking）がデフォルトONで `max_tokens` を消費するため 6000 → 16000 に。`effort` を明示
- **気づき**: Haiku 4.5 は最小キャッシュ長が 4096 トークンで、このシステムプロンプトでは prompt caching が実は効いていなかった（5.5 で 512 に下がり有効に）

### キャッシュ戦略：Upstash Redis + filesystem フォールバック

- **理由**: 大会情報は **数ヶ月単位で変化しない** → TTL 30 日で十分
- **キー**: `SHA-256(レース×出発×競技×パスポート) → 16文字 hex key`
- **多層バックエンド**:
  1. **Upstash Redis** が `UPSTASH_REDIS_REST_URL` + `_TOKEN` env で利用可能なら最優先 → **共有URLが本当に動く**
  2. ローカル開発時は `.cache/briefings/` ファイルシステム（restart 後も持続）
  3. Vercel serverless で Redis 未設定時は `/tmp/komebound/briefings/`（ephemeral だが同一インスタンス内では効く）
- **コスト**: Upstash 無料枠 10,000 req/day で個人プロダクトには十分

### なぜ SSG（全44大会ページ）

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

### テスト戦略

| 層 | ツール | 何を保証するか |
|---|---|---|
| ロジック | Vitest 99件 | JSON 抽出・検証、URL 無害化、生成ループ（偽クライアントで pause_turn / refusal / ストリーム進捗）、NDJSON 読み取り（チャンク境界・マルチバイト分割）、エラーの公開メッセージ化 |
| E2E | Playwright 34件（デスクトップ + Pixel 7） | 本番ビルドに対して、入力 → ライブ進捗 → 結果ページの全フロー、ストリーム中エラー、レート制限、`javascript:` URL が描画されないこと、大会一覧・地図 |
| アクセシビリティ | axe-core | 全ページ + 生成中画面で WCAG 2.1 AA の serious / critical 違反ゼロ |

生成 API はブラウザ内でスタブするので、**CI は API キー不要・コストゼロ**。
E2E を入れた時点で、カードから大会詳細ページへのリンク欠落、低コントラストの文字（/races だけで88箇所）、
ボタンのアクセシブルネーム不一致などが見つかり、修正した。

## セキュリティ

公開エンドポイントが API 料金を使い、AI の出力をそのまま画面に出す構成なので、次の点を設計で塞いでいる。

| リスク | 対策 |
|---|---|
| AI 出力に `javascript:` URL が混ざる（プロンプトインジェクション → 共有URL経由の保存型XSS） | 出典・公式サイトの URL は http(s) のみ通す。生成時とレンダリング時の二重チェック（`lib/safe-url.ts`） |
| 第三者が大量生成して API 料金を燃やす | キャッシュミス時のみ IP 単位で 5回/時 のレート制限（`@upstash/ratelimit`）。上限は Anthropic の利用上限で二重化 |
| 入力欄からの指示注入 | 入力を区切り文字除去・120字上限でサニタイズし、プロンプト上で「データであり指示ではない」と明示 |
| 共有 URL の ID 経由のパストラバーサル | ID は 16桁の16進のみ受け付け、それ以外はストレージに触れない |
| API キー漏洩 | キーはサーバー側の環境変数のみ。`.env.local` は gitignore、履歴にも含まれていないことを確認済み |

### なぜ Edge runtime で OGP 生成

- **理由**: 静的画像だと全ページ同じになる、レース別カスタムしたい時に拡張可能
- **実装**: `app/opengraph-image.tsx` で `next/og` ImageResponse
- **学び**: Edge runtime には絵文字フォントがない → 絵文字使用不可、`KOMEBOUND` 文字のみで実装

---

## ローカル起動

```bash
cp .env.example .env.local
# 認証: `ant auth login`（ブラウザでサインイン）または .env.local に ANTHROPIC_API_KEY
# UPSTASH_* は任意。未設定ならローカルのファイルキャッシュで動き、レート制限は無効

npm install
npm run dev      # http://localhost:3000
npm test         # 単体テスト（ネットワーク・API 不要）

npx playwright install chromium   # 初回のみ
npm run build && npm run test:e2e # E2E + アクセシビリティ（API 不要）
npm run screenshots               # README 用スクリーンショットを再生成
```

---

## ディレクトリ構成

```
app/
  page.tsx                  # ホーム（入力フォーム + ヒーロー）
  about/page.tsx            # 開発ストーリー + 技術詳細
  races/page.tsx            # レースディレクトリ（検索・フィルタ・地図）
  races/[slug]/page.tsx     # 個別レースページ（SSG + OG metadata）
  briefing/[id]/page.tsx    # 生成結果
  api/generate/             # POST: 遠征プラン生成
  api/briefing/[id]/        # GET: ID指定で取得（共有URL対応）
  api/health/               # GET: ヘルスチェック
  opengraph-image.tsx       # 動的OGP画像生成 (Edge runtime)
  sitemap.ts / robots.ts    # SEO

components/
  InputForm.tsx             # 入力 + オートコンプリート
  RaceCard.tsx              # ディレクトリカード
  RaceList.tsx              # フィルタ + 検索
  BriefingReport.tsx        # 結果ページ（フェーズ別構造化）
  BriefingClient.tsx        # 結果ページ クライアント側ロジック
  SectionCard.tsx           # 折りたたみ式セクション
  SourceChips.tsx           # 出典リンク（URL 検証済みのみ表示）
  AppsCard.tsx              # 現地アプリ専用カード
  WorldMap.tsx              # 世界地図（Leaflet を client のみで遅延読み込み）
  Checklist.tsx             # スポーツ別チェックリスト
  ShareBar.tsx              # シェア + PDF
  QuickLinks.tsx            # アフィリ動線
  RecentPlans.tsx           # 履歴
  LoadingScreen.tsx         # 生成中UI（実際の検索・執筆進捗を表示）

lib/
  claude.ts                 # Claude 呼び出し（ストリーミング・pause_turn 再開・停止理由の処理）
  generate-events.ts        # 進捗イベント型・SectionTracker・進捗率・NDJSON リーダー
  generate-client.ts        # クライアント側: JSON / NDJSON の両方を処理
  api-errors.ts             # エラー → 利用者向けメッセージ（内部情報を出さない）
  prompts.ts                # プロンプト定義 + 競技別指示
  briefing-parse.ts         # モデル出力の JSON 抽出・検証・正規化
  briefing-input.ts         # リクエスト入力の検証・サニタイズ
  safe-url.ts               # http(s) 以外の URL を落とす
  cache.ts                  # SHA-256 キー + Upstash / filesystem キャッシュ
  rate-limit.ts             # 生成のレート制限
  redis.ts                  # Upstash クライアント（キャッシュと共用）
  races.ts / race-coords.ts # 大会シードデータ / 地図用座標
  types.ts                  # 型定義
  url.ts                    # BASE URL ヘルパー
  *.test.ts                 # Vitest（生成ループは偽クライアントで検証）

e2e/
  generate.spec.ts          # 生成フロー・ライブ進捗・エラー・XSS 防御
  pages.spec.ts             # 各ページ + axe アクセシビリティ
  screenshots.spec.ts       # README 用スクリーンショット
  fixtures/briefing.json    # 実際の生成結果（Gold Coast Marathon）
```

---

## Limitations & Future Work

完成度を上げるために、自覚している課題と次のステップ：

### Known Limitations
- **生成に約60秒かかる**：Web 検索を含むため。待ち時間は実際の進捗をストリーミング表示して緩和
- **生成内容の正確性**：AI の要約なので誤りがあり得る。出典リンクと「公式で要確認」の明示で補っている
- **品質の回帰検知**：形式（JSON・URL・列挙値）はテストで保証しているが、内容の正しさを測る評価セットはまだない
- **多言語化**：日本語のみ
- **Race Directory**：44大会のみ（HYROX 全シリーズ、70.3 系列、ウルトラ追加余地）

### Future Work
- [x] ストリーミング表示で 60秒の待ち時間 UX を改善（v0.3.0）
- [x] E2E + アクセシビリティテスト（v0.3.0）
- [ ] 生成品質の評価セット（代表的な大会 × パスポートで回帰チェック）
- [ ] レースごとの動的 OGP 画像（大会名 + 国旗）
- [ ] 主要マラソン・ウルトラ追加（Tokyo, Comrades, Western States 等）
- [ ] Race Directory への投稿フォーム（手動承認）
- [ ] PWA 対応（オフラインでもプラン閲覧可）
- [ ] 英語版（海外アスリート向け）

---

## License

[MIT](./LICENSE)

生成された情報は参考情報であり、ビザ等の重要事項は必ず公式機関でご確認ください。
