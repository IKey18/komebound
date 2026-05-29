# KomeBound — 海外レース遠征プラン

[![Live](https://img.shields.io/badge/Live-komebound.vercel.app-a3e635?style=flat-square)](https://komebound.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)

> 海外トライアスロン・マラソンの遠征準備を、レース名を入力するだけで1ページに集約する Webアプリ。

ビザ・移動・食事・天気・機材輸送・通貨・現地アプリまで、持久系アスリートが遠征で本当に必要な情報を Claude API + Web Search で生成。観光客向けの情報ではなく、IRONMAN を完走するためのインテルに特化。

**Live:** https://komebound.vercel.app  
**Brand:** 「Kome（米）」= 日本のカーボローディング × 「Bound」= レースへ向かう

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
- 🏁 **44大会 Race Directory** — IRONMAN Full Distance 全大会、World Marathon Majors、UTMB、HYROX
- ✅ **遠征チェックリスト** — スポーツ別 45項目以上、ローカル永続化
- 📄 **PDF 出力** — 印刷用 CSS で綺麗な PDF をブラウザだけで生成
- 🔗 **Quick Links** — フライト・ホテル・eSIM 検索を1クリック導線
- 📱 **シェアバー** — X / LINE / クリップボード対応
- 🗂️ **履歴** — 直近5件のプランを再アクセス
- 🌐 **OGP動的生成** — 各レースに個別のシェアカード

---

## アーキテクチャ

```mermaid
flowchart TB
    User([User]) -->|入力| Form[InputForm with Autocomplete]
    Form -->|POST| API[/api/generate]

    API -->|hash + lookup| Cache{(SHA-256 Cache<br/>filesystem)}
    Cache -->|HIT, 0 token cost| Result
    Cache -->|MISS| Claude

    Claude[Claude Haiku 4.5<br/>w/ web_search tool] -->|JSON| Parse[Parse + Sanitize<br/>strip cite tags]
    Parse -->|raceMeta + 9 sections| API
    API -->|write| Cache
    API -->|JSON| Result[BriefingReport<br/>phase-grouped UI]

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
| Frontend | Next.js 14 (App Router) / TypeScript / Tailwind CSS |
| Intelligence | Anthropic Claude (Haiku 4.5) / Web Search Tool / Prompt Caching |
| Backend | Next.js API Routes (Node + Edge) / SHA-256 file cache |
| Rendering | SSG (44 race pages) + Dynamic API + Client state |
| Image | next/og dynamic OG image (Edge runtime) |
| Infra | Vercel / Vercel Analytics |

---

## 技術選定の判断

### なぜ Claude Haiku 4.5（Sonnet ではなく）

- **コスト**: 出力 token 単価が Sonnet 4.6 の約 1/5
- **品質**: 9セクションの構造化日本語生成は Haiku で十分品質
- **判断**: 1リクエスト約 $0.02-0.05 に抑えた（Sonnet なら $0.15-0.25）
- **トレードオフ**: 一部の文化的ニュアンスは Sonnet の方が上だが、料金差を許容できなかった

### キャッシュ戦略：Upstash Redis + filesystem フォールバック

- **理由**: 大会情報は **数ヶ月単位で変化しない** → TTL 30 日で十分
- **キー**: `SHA-256(レース×出発×競技×パスポート) → 16文字 hex key`
- **多層バックエンド**:
  1. **Upstash Redis** が `UPSTASH_REDIS_REST_URL` + `_TOKEN` env で利用可能なら最優先 → **共有URLが本当に動く**
  2. ローカル開発時は `.cache/briefings/` ファイルシステム（restart 後も持続）
  3. Vercel serverless で Redis 未設定時は `/tmp/race-ready/briefings/`（ephemeral だが同一インスタンス内では効く）
- **コスト**: Upstash 無料枠 10,000 req/day で個人プロダクトには十分

### なぜ SSG（全44大会ページ）

- **SEO**: 各大会で個別の indexable URL & OG metadata
- **速度**: 静的HTML→1st Paint 即座
- **コスト**: ビルド時に1回生成、リクエスト時の計算ゼロ

### なぜ 9セクション構造化 JSON 出力

- **理由**: 自由テキスト出力だと UI に落とし込めない、可変
- **実装**: プロンプトで厳格な JSON schema を指示 + パース時に堅牢な括弧追跡で抽出
- **失敗対策**: web_search が `<cite>` タグ等を挿入してくる → 自動 strip

### なぜ Edge runtime で OGP 生成

- **理由**: 静的画像だと全ページ同じになる、レース別カスタムしたい時に拡張可能
- **実装**: `app/opengraph-image.tsx` で `next/og` ImageResponse
- **学び**: Edge runtime には絵文字フォントがない → 絵文字使用不可、`KOMEBOUND` 文字のみで実装

---

## ローカル起動

```bash
cp .env.example .env.local
# .env.local に ANTHROPIC_API_KEY を設定

npm install
npm run dev
# http://localhost:3000
```

---

## ディレクトリ構成

```
app/
  page.tsx                  # ホーム（入力フォーム + ヒーロー）
  about/page.tsx            # 開発ストーリー + 技術詳細
  races/page.tsx            # レースディレクトリ（検索・フィルタ）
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
  AppsCard.tsx              # 現地アプリ専用カード
  Checklist.tsx             # スポーツ別チェックリスト
  ShareBar.tsx              # シェア + PDF
  QuickLinks.tsx            # アフィリ動線
  RecentPlans.tsx           # 履歴
  LoadingScreen.tsx         # 生成中UI

lib/
  claude.ts                 # Claude API ラッパー（リトライ・パース）
  prompts.ts                # プロンプト定義 + 競技別指示
  cache.ts                  # SHA-256 サーバーキャッシュ
  races.ts                  # 大会シードデータ + メタ
  types.ts                  # 型定義
  url.ts                    # BASE URL ヘルパー
```

---

## Limitations & Future Work

完成度を上げるために、自覚している課題と次のステップ：

### Known Limitations
- **共有URL機能**：現状 `sessionStorage` 依存で、URL を他人に送っても開けない
- **キャッシュの永続性**：filesystem cache は Vercel serverless で揮発する（`/tmp` ephemeral）
- **テストカバレッジ**：lib 層のみ単体テストあり、UI コンポーネントは未テスト
- **多言語化**：日本語のみ（v2 で英語版を予定）
- **Race Directory**：44大会のみ（HYROX 全シリーズ、70.3 系列、ウルトラ追加余地）

### Future Work
- [ ] Vercel KV / Upstash Redis 化で共有URL機能を本格化
- [ ] ストリーミング表示で 50秒の待ち時間 UX を改善
- [ ] レースごとの動的 OGP 画像（大会名 + 国旗）
- [ ] 主要マラソン・ウルトラ追加（Tokyo, Comrades, Western States 等）
- [ ] Race Directory への投稿フォーム（手動承認）
- [ ] PWA 対応（オフラインでもプラン閲覧可）
- [ ] 英語版（海外アスリート向け）

---

## License

[MIT](./LICENSE)

生成された情報は参考情報であり、ビザ等の重要事項は必ず公式機関でご確認ください。
