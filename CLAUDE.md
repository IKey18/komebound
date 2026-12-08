# CLAUDE.md — KomeBound Project Handover

> Claude (or any AI assistant) を新しいセッションで使う時のコンテキスト引継ぎ文書。
> このプロジェクト KomeBound の現状・設計判断・ハマりどころを 1 ファイルで把握できる。

---

## 1. このプロダクトは何か

**KomeBound** — 海外レース遠征プラン生成 Webアプリ

レース名と出発地・パスポート国を入力すると、Claude API + Web Search で **9 セクションの遠征プラン**（ビザ / フライト / 宿泊 / 食事 / 気候 / 機材輸送 / 通貨 / 注意事項 / 現地アプリ）を 1 ページに生成。観光客向け情報ではなく **持久系アスリート（トライアスロン・マラソン・HYROX・ウルトラ）特化**。

- **Brand etymology**: 「Kome（米）」= 日本のカーボローディング × 「Bound」= レースへ向かう
- **Original name**: 開発中は "RaceReady" だったが、URL 衝突回避＋識別性で改名
- **Live**: https://komebound.vercel.app
- **Repo**: https://github.com/IKey18/komebound
- **Owner**: IKey18 (GitHub) / `213277443+IKey18@users.noreply.github.com`（git author email）

---

## 2. プロダクトの完成度

**就活ポートフォリオとして "ちゃんとしたもの" と評価されるレベル**を目指して作った。現在 v0.4.0（渡航の基本・準備タイムライン・時差調整プラン・サンプルページ・デザイン刷新、CHANGELOG.md 参照）。

### ✅ 動いてる機能
- 9セクション遠征プラン生成（Claude Haiku 5.5 + web_search tool、約60秒で生成、同条件はキャッシュ即時）
- 共有URL（Upstash Redis に30日保存、他人のブラウザでも開ける）
- 生成のレート制限（キャッシュミス時のみ IP ごと 5回/時）
- 55大会のレースディレクトリ（IRONMAN Full Distance 全大会 + WMM + アジア・オセアニアのマラソン + Comrades / WSER / UTMB / Lavaredo + HYROX Singapore）
- 各レース個別ページ SSG（55 ページ）= 大会ガイド: At a glance、渡航の基本、準備タイムライン、時差調整プラン、大会別 OG 画像
- **渡航の基本**（`lib/countries.ts` + `lib/travel.ts`、静的データ・生成しない）: 時差（Intl longOffset で夏時間対応）、成田からの距離・直行便換算、日本国籍の入国条件+公式URL、通貨、電源、緊急番号、通行方向、チップ。25か国
- **準備タイムライン**（`lib/prep-timeline.ts`）: レース日から逆算。結果ページでは raceDate から実日付、過去は薄く・次を強調（「今日」はマウント後に取得）
- **時差調整プラン**（`lib/jetlag-plan.ts`）: 東回り=前倒し / 西回り=後ろ倒し、出発前最大3時間、当日の残りずれ。2時間未満のずれでは出さない
- `/sample`: 実際の生成結果（`data/sample-briefing.json`、E2E と共用）をプリレンダー。生成コストゼロで出力例を見せる
- ホーム: 使い方 / サンプルプレビュー / 直近開催の大会（月で判定、ISR 1日）/ FAQ（FAQPage JSON-LD）
- SVG 国旗（`components/Flag.tsx`、`public/flags`、`npm run flags` で country-flag-icons から必要分だけコピー）
- Web App Manifest + アプリアイコン（`app/icon.tsx` / `apple-icon.tsx`）
- **インタラクティブ世界地図** (`/races` Map view、react-leaflet + CARTO dark tiles)
- レース日カウントダウン（Days:Hrs:Min ライブ更新）
- スポーツ別チェックリスト（45項目以上、localStorage 永続）
- PDF 出力（印刷用 CSS）
- シェアバー（X / LINE / URLコピー / Native Share）
- .ics カレンダー追加
- レース履歴（直近5件、localStorage）
- レース入力オートコンプリート（全大会から候補表示）
- ホーム入力例ボタン（IRONMAN Texas / Berlin / HYROX）
- 動的 OGP 画像（Edge runtime、X/LINE シェア時のカード）
- カスタム 404 ページ
- モバイル用 FAB TOC（結果ページのセクションジャンプ）
- アクセシビリティ: focus-visible リング、skip-to-content リンク、aria-* 整備
- ダークモード固定（zinc-950 ベース、ライム/シアン アクセント）

### ⚠️ 既知の制限
- **Vercel Hobby 制限**: 同一プロジェクトで author 違う commit が稀にブロックされることがある → 解決済（git config を IKey18 メールに統一）
- **生成品質の評価セットなし**: 形式はテストで保証、内容の正しさの回帰検知は未整備
- **静的な国情報の鮮度**: 入国条件などは 2026年12月時点（`COUNTRY_INFO_AS_OF`）。変更検知は手動
- **本番 Upstash に届かない状態が続いている**（2026-12 時点、`/api/health` の `cacheReachable:false`）: 原因は Upstash 側で DB `komebound`（sincere-gnu）が DELETED になったこと（ログは `getaddrinfo ENOTFOUND`）。Restore は不可だったので、東京リージョンで新しい DB を作り、Vercel の `UPSTASH_REDIS_REST_URL` / `_TOKEN` を差し替えて Redeploy する必要がある（ユーザーの作業）。それまで共有URLは 503「一時的に開けません」、キャッシュなし、レート制限なし（fail-open）。fail-open/closed の方針はユーザー判断待ち

---

## 3. 技術スタック

| Layer | Tech |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Lang | TypeScript (strict) |
| Style | Tailwind CSS (dark mode class strategy) |
| AI | Anthropic Claude Haiku 5.5 (`claude-haiku-5-5`) + `web_search_20250305` + prompt caching, `@anthropic-ai/sdk` 0.95 |
| Cache / Rate limit | Upstash Redis (REST API) → filesystem fallback / `@upstash/ratelimit` |
| Map | react-leaflet 5 + Leaflet, CARTO dark tiles (API key 不要) |
| OG画像 | next/og (Edge runtime) |
| Testing | Vitest |
| Deploy | Vercel + Vercel Analytics |
| CI | GitHub Actions (typecheck + lint + build + test) |

---

## 4. ディレクトリ構成

```
app/
  page.tsx                    # ホーム（ヒーロー + 入力フォーム + Why セクション）
  layout.tsx                  # 全体レイアウト + ヘッダー + フッター
  globals.css                 # ダークテーマ変数, print CSS, focus rings
  not-found.tsx               # カスタム 404
  opengraph-image.tsx         # 動的 OGP 画像 (Edge runtime)
  sitemap.ts / robots.ts      # SEO
  about/page.tsx              # 開発ストーリー + 技術スタック + Architecture Highlights
  races/page.tsx              # レースディレクトリ（Grid/Map 切替 + フィルタ）
  races/[slug]/page.tsx       # 個別レースページ (SSG)
  briefing/[id]/page.tsx      # 生成結果ページ wrapper
  api/generate/route.ts       # POST: プラン生成 (Anthropic SDK)
  api/briefing/[id]/route.ts  # GET: ID指定で取得（共有URL用）
  api/health/route.ts         # ヘルスチェック + cache backend 表示

components/
  InputForm.tsx               # 入力 + オートコンプリート + 例ボタン + prefill インジケーター
  BriefingClient.tsx          # 結果ページ クライアント側ロジック（履歴保存 + フォールバック）
  BriefingReport.tsx          # 結果ページ メインUI（フェーズ別構造 + TL;DR + 関連UIまとめ）
  SectionCard.tsx             # 折りたたみ式セクション（markdown 風レンダ + linkify）
  SourceChips.tsx             # 出典リンク（safeHttpUrl を通ったものだけ表示）
  AppsCard.tsx                # 現地アプリ専用カード（アプリアイコン + Store 検索リンク）
  RaceCard.tsx                # /races ディレクトリのカード
  RaceList.tsx                # /races フィルタ + Grid/Map view 切替
  WorldMap.tsx / WorldMapInner.tsx  # 地図（Leaflet は window 必須なので dynamic ssr:false）
  Countdown.tsx               # レース日カウントダウン
  Checklist.tsx               # スポーツ別チェックリスト
  ShareBar.tsx                # シェア + PDF
  AddToCalendarButton.tsx     # .ics ダウンロード
  QuickLinks.tsx              # フライト/ホテル/eSIM アフィリ動線
  RecentPlans.tsx             # 履歴
  LoadingScreen.tsx           # 生成中UI（NDJSON の実イベントで Researching/Organizing/Writing + 9項目グリッド）
  MobileToc.tsx               # モバイル用 FAB セクション目次
  TravelEssentials.tsx        # 渡航の基本タイル（サーバーでも描画可）
  PrepTimeline.tsx            # 準備タイムライン（'use client'、今日はマウント後）
  JetLagPlan.tsx              # 時差調整プラン
  SectionHeading.tsx / Flag.tsx

lib/
  claude.ts                   # Claude 呼び出し（pause_turn 再開, refusal/max_tokens → GenerationError, client 注入可）
  prompts.ts                  # プロンプト定義（今日の日付, raceMeta + 9 sections + apps.items, 競技別指示）
  briefing-parse.ts           # 出力テキストから JSON 抽出 → 検証・正規化（URL/enum/日付/欠損セクション）
  briefing-input.ts           # リクエスト body の検証とサニタイズ（ルートで1回だけ）
  safe-url.ts                 # http(s) 以外の URL を落とす
  cache.ts                    # SHA-256 キー + Upstash > filesystem, ID 形式検証
  rate-limit.ts               # 生成のレート制限（Redis 無しなら素通し）
  redis.ts                    # Upstash クライアント（cache と rate-limit で共用）
  races.ts                    # 大会シードデータ + sport tints/icons
  race-coords.ts              # 大会の lat/lng（地図用、別ファイルで管理）
  countries.ts                # 国別の静的渡航情報（日本国籍向け）
  travel.ts                   # raceTimeZone / hoursFromJapan / greatCircleKm / jetLag / raceTravel / findRaceByName
  prep-timeline.ts / jetlag-plan.ts
  sample.ts / text.ts         # サンプルプラン / previewLine（server でも使えるよう client ファイルから分離）
  types.ts                    # 型定義 + SPORTS / SECTION_TITLES などの定数
  url.ts                      # BASE URL ヘルパー（layout の metadataBase で使用）

lib/*.test.ts                 # Vitest 単体テスト 135件（生成ループは偽クライアントで検証）
e2e/*.spec.ts                 # Playwright E2E 56件（desktop + Pixel 7、axe WCAG 2.1 AA、生成はブラウザ内スタブ、別TZでのハイドレーション、横スクロール検査）
.github/workflows/ci.yml      # GitHub Actions CI
```

---

## 5. 重要な設計判断

### Claude Haiku を選んだ理由（現在 Haiku 5.5）
- 調べた内容を構造化日本語にまとめる作業で、深い推論は要らない。ユーザーはコストに敏感
- Haiku 5.5 はトークン単価が 4.5 の約1/10。費用の大半は Web 検索料（最大5回）
- Haiku 5.5 移行で変わった点: adaptive thinking がデフォルトONで max_tokens を消費（16000 に）、`effort` を明示（medium）、temperature/prefill は 400、`refusal` 停止がある（Haiku はサーバー側 fallback なし）
- dynamic filtering 付きの `web_search_20260209` は Haiku では使えない → `web_search_20250305` のまま

### prompt caching + max_uses で API コスト抑制
- `cache_control: { type: 'ephemeral' }` を system prompt に。Haiku 4.5 は最小 4096 トークンで実は効いていなかった、5.5 は 512 で有効
- 今日の日付はシステムプロンプトではなくユーザーメッセージ側に置く（キャッシュの prefix を壊さないため）
- web_search に `max_uses: 5` → 内部検索回数キャップ

### セキュリティ
- AI 出力の URL は `safeHttpUrl` で http(s) のみ（生成時 `briefing-parse.ts` + 表示時 `SourceChips` / `BriefingReport` の二重）。React 18 は `javascript:` href を描画するので、共有 URL 経由の保存型 XSS 対策
- `/api/generate` はキャッシュミス時だけ IP 単位でレート制限。Redis 障害時は通す（Anthropic の利用上限が最後の砦）
- 共有 URL の ID は `/^[0-9a-f]{16}$/` 以外はストレージに渡さない（filesystem backend のパストラバーサル対策）

### キャッシュ多層化
- 大会情報は数ヶ月単位で変化しない → TTL 30 日
- キー: `SHA-256(レース×出発×競技×パスポート) → 16文字 hex`
- バックエンド優先順位:
  1. **Upstash Redis** (env vars 設定時) → 共有URL本格化
  2. **filesystem** (`.cache/briefings/` local, `/tmp/komebound/briefings/` Vercel)
- 切替は env var 検出だけ、コードロジックは同じ
- `activeBackendName()` で `/api/health` から確認可能
- 読み取りは `cacheLookupById` が found / missing / unavailable を返す。`/api/briefing/[id]` は unavailable を 503 にし、結果ページは「一時的に開けません」を出す（404 と混ぜない）
- ブラウザ側: 開いたプランは `lib/plan-store.ts` が localStorage に本体ごと最大5件保存（`komebound_history` + `komebound_plan_<id>`）。結果ページは sessionStorage → localStorage → API の順に探す
- `vercel.json` の Cron が毎日 03:00 JST に `/api/health` を叩く（Redis に ping）

### SSG vs SSR
- /races/[slug] は `generateStaticParams` で全55ページ事前ビルド
- 個別レースは中身が変わらない → 静的最強
- /briefing/[id] は動的（生成内容ごと違う）

### JSON 出力の堅牢化
- Claude が `<cite>` タグを混入 → 自動 strip
- 出力テキストから `sections` を持つ最初の JSON を抽出（検索中の前置き文や別の `{}` を飛ばす）
- `normalizeBriefing` で検証・正規化。欠けたセクションはプレースホルダ、全部空なら拒否してキャッシュしない
- `pause_turn` は assistant の content をそのまま積んで再送（最大3回）
- Structured Outputs（`output_config.format`）は web search の citations と併用不可（400）なので使わない
- 529 (overloaded) は SDK の自動リトライ 5 回。エラーは SDK の型付き例外で判定

### ダークモード固定
- 最初は dual mode 試したが SectionCard だけ light/dark 残ってちぐはぐに
- `<html className="dark">` 強制で dark 優先固定
- 各コンポーネントの `dark:` クラスは生かしたまま（リファクタ余地）

---

## 6. デプロイ・運用

### Vercel
- Project: `komebound` (allen-s-projects111 team)
- Connected GitHub: `IKey18/komebound`
- Custom domain なし、`komebound.vercel.app` 使用
- 環境変数 (Production + Preview):
  - `ANTHROPIC_API_KEY` (Anthropic Console 発行)
  - `NEXT_PUBLIC_APP_URL=https://komebound.vercel.app`
  - `UPSTASH_REDIS_REST_URL` (Upstash)
  - `UPSTASH_REDIS_REST_TOKEN` (Upstash)

### Upstash Redis
- DB name: `komebound`
- Region: Asia-Pacific (Tokyo)
- Free Tier (10k req/day で十分)

### GitHub Actions CI
- Push / PR で `npm audit` + `tsc --noEmit` + `eslint .`（ESLint 9 flat config）+ `next build` + `vitest run` + Playwright E2E（別ジョブ、失敗時はレポートを artifact 保存）
- ANTHROPIC_API_KEY はビルド時には不要（dummy で OK）

### ローカル起動
```bash
cp .env.example .env.local
# ANTHROPIC_API_KEY を設定
npm install
npm run dev          # http://localhost:3000
npm test             # 135 tests（ネットワーク不要）
npm run test:e2e     # 要 npm run build。56 E2E（API 不要）
npm run screenshots  # docs/screenshots/ を再生成
npm run build        # 本番ビルド検証
```

---

## 7. 過去のハマりどころ（リプレイ回避用）

### Claude API 401
- Vercel に貼ったキーが古かった/間違ってた
- → Anthropic Console で新キー発行して Vercel env 上書き → Redeploy

### Claude API 529 (Overloaded)
- Anthropic 側の負荷スパイク、コードは無罪
- → SDK の `maxRetries: 5` で自動救済、それでもダメな時はユーザーに「混雑中」と明示

### Vercel "Blocked" deployment
- Hobby plan で git author が project owner と違うと稀に block
- → git config を `IKey18 <213277443+IKey18@users.noreply.github.com>` に統一して解決
- → 緊急時は GitHub Web UI で直接 commit すれば owner author で通る

### Next.js dev server CSS 不在
- OneDrive 同期と `.next/` キャッシュ rename が衝突して CSS が 404 配信に
- → `rm -rf .next && npm run dev` で復旧

### OneDrive 同期パニック
- `.next/` 内ファイルが大量に変動して OneDrive が削除確認ダイアログ連発
- → `.next/` を OneDrive の「常にこのデバイスに保持」に設定 or 同期除外

### Vercel project rename
- プロジェクト名変えても auto URL (`<name>.vercel.app`) は引き継がれない
- → Domains タブで新 URL を手動 Add 必要
- → 旧 URL は Remove 推奨（SEO 重複回避）

### Edge runtime と絵文字
- 以前は絵文字入り OGP が空 PNG になった。v0.4.0 の大会別 OG では国旗絵文字・日本語とも描画されることを確認済み（本番 /opengraph-image も日本語表示）
- 画面側の国旗絵文字は Windows で2文字表示になるので SVG（Flag コンポーネント）を使う

### プリレンダーとハイドレーション（v0.4.0）
- `/sample` はビルド時に静的化される。BriefingReport で現在時刻やローカルTZに依存する値を描画すると本番（UTC）でハイドレーションエラー
- → 作成日時は `timeZone: 'Asia/Tokyo'` 固定、カウントダウン/残日数はマウント後に計算
- `npm run build` を dev サーバー起動中に走らせると `.next` が上書きされて dev が壊れる（main-app.js 404）→ dev を止めてからビルド

### OneDrive 上の .next
- `next build` が `EINVAL: readlink ...edge-runtime-webpack.js` で落ちる → `rm -rf .next` して再ビルド
- `next start` を止めても node が残ってポートを握ることがある → 古いビルドのチャンクを返して CSS/JS が 404 になる。ポートの持ち主を止める

### ストリーミング（v0.3.0）
- ストリーム途中のエラーは HTTP ステータスなしの APIError（`type` のみ）→ `lib/api-errors.ts` で両方見る
- `route.fulfill` はストリームできないので、進捗画面の E2E はページ内で fetch を差し替える（`stubSlowGeneration`）
- Playwright の fixture 引数 `use` は react-hooks lint が誤検知 → `provide` に改名

### 日本語パス + Next.js
- `C:\Users\<user>\OneDrive\デスクトップ\rece-ready` で git や fs 系がたまにメッセージ化け
- → 動作には影響なし、英字パスに移すと完全解決（OneDrive 制約で今は据置）

---

## 8. 次にやるなら

### コスト変動なしで効くもの
- **2レース比較**: "Texas vs Cozumel どっち" UI、1日
- **race detail に countdown 統合**: /races/[slug] にも巨大カウントダウン
- **フライト時刻つき時差調整**: 出発・到着時刻から機内で寝るべき時間帯を出す
- **国情報の追加**: ベトナム（開発者の IRONMAN Danang）などディレクトリ外の国
- **生成品質の評価セット**: 代表的な大会 × パスポートの組で、モデル・プロンプト変更時の回帰チェック

### コスト変動あり
- **70.3 series 追加**: IRONMAN 70.3 全80大会 → race-coords.ts 拡大
- **マラソン追加**: ahotu.com 参考に 10,000人以上の主要 20-30 大会
- **HYROX 全シーズン**: hyrox.com 公式から拾う

### 信頼性
- **Sentry / Logflare 連携**: 本番エラー追跡

### 収益化（将来）
- Booking.com / Airalo アフィリエイトコード仕込み (`QuickLinks` 既に動線あり)
- Google AdSense (PV 増えてから)

---

## 9. 開発フローのコンベンション

- ブランチ: 現状 main 直 push が多い。今後 feature branch + PR 推奨
- コミットメッセージ: 英語、imperative mood 推奨（"Add X" / "Fix Y" / "Refactor Z"）
- ファイル命名: PascalCase コンポーネント、kebab-case URL slug、camelCase 変数
- import: `@/` alias で project root 起点
- console.log: 本番コードでは原則使わない（`[cache] backend:` ログのみ意図的）

---

## 10. このプロジェクトの「物語」

開発者自身が **IRONMAN Vietnam Danang** への遠征を計画したとき、ビザ・バイク輸送・カーボローディング店・配車アプリを別々のサイトで集めるのに 6時間で12サイトを行き来していた。
旅行系サービスは観光客向けで、アスリート視点（「Tesco が徒歩5分」「JAL のバイク輸送 ¥20,000」みたいな粒度）が抜けていた。
だったら作ろうと思った。それが KomeBound の始まり。

就活ポートフォリオでは "なぜ作ったか" の説得力が技術力以上に評価される。この物語を About ページと README で語っている。

---

## 11. 連絡先・参考URL

- Live: https://komebound.vercel.app
- Repo: https://github.com/IKey18/komebound
- Anthropic Console: https://console.anthropic.com
- Vercel Dashboard: https://vercel.com/allen-s-projects111/komebound
- Upstash Console: https://console.upstash.com
