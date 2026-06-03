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

**就活ポートフォリオとして "ちゃんとしたもの" と評価されるレベル**を目指して作った v0.1.0。

### ✅ 動いてる機能
- 9セクション遠征プラン生成（Claude Haiku 4.5 + web_search tool、約60秒で生成、同条件はキャッシュ即時）
- 44大会のレースディレクトリ（IRONMAN Full Distance 全大会 + WMM 6 + UTMB + HYROX Singapore）
- 各レース個別ページ SSG（44 ページ、OG metadata 付き）
- **インタラクティブ世界地図** (`/races` Map view、react-simple-maps)
- レース日カウントダウン（Days:Hrs:Min ライブ更新）
- スポーツ別チェックリスト（45項目以上、localStorage 永続）
- PDF 出力（印刷用 CSS）
- シェアバー（X / LINE / URLコピー / Native Share）
- .ics カレンダー追加
- レース履歴（直近5件、localStorage）
- レース入力オートコンプリート（44大会から候補表示）
- ホーム入力例ボタン（IRONMAN Texas / Berlin / HYROX）
- 動的 OGP 画像（Edge runtime、X/LINE シェア時のカード）
- カスタム 404 ページ
- モバイル用 FAB TOC（結果ページのセクションジャンプ）
- アクセシビリティ: focus-visible リング、skip-to-content リンク、aria-* 整備
- ダークモード固定（zinc-950 ベース、ライム/シアン アクセント）

### ⚠️ 既知の制限
- **Vercel Hobby 制限**: 同一プロジェクトで author 違う commit が稀にブロックされることがある → 解決済（git config を IKey18 メールに統一）
- **streaming 表示はまだ**: LoadingScreen の ✓進行表示で代替してる（本物のリアルタイム streaming は未実装）
- **UIコンポーネントのテストなし**: lib 層のみ単体テスト 30件
- **世界地図はモバイルで操作やや重い**: 検討候補は LeafletJS への乗り換え

---

## 3. 技術スタック

| Layer | Tech |
|---|---|
| Framework | Next.js 14 (App Router) |
| Lang | TypeScript (strict) |
| Style | Tailwind CSS (dark mode class strategy) |
| AI | Anthropic Claude Haiku 4.5 (`claude-haiku-4-5-20251001`) + web_search tool + prompt caching |
| Cache | Upstash Redis (REST API) → filesystem fallback |
| Map | react-simple-maps@3 + d3-geo + world-atlas TopoJSON CDN |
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
  SectionCard.tsx             # 折りたたみ式セクション（markdown 風レンダ + linkify + favicon sources）
  AppsCard.tsx                # 現地アプリ専用カード（アプリアイコン + Store 検索リンク）
  RaceCard.tsx                # /races ディレクトリのカード
  RaceList.tsx                # /races フィルタ + Grid/Map view 切替
  WorldMap.tsx                # 世界地図ビュー（react-simple-maps）
  Countdown.tsx               # レース日カウントダウン
  Checklist.tsx               # スポーツ別チェックリスト
  ShareBar.tsx                # シェア + PDF
  AddToCalendarButton.tsx     # .ics ダウンロード
  QuickLinks.tsx              # フライト/ホテル/eSIM アフィリ動線
  RecentPlans.tsx             # 履歴
  LoadingScreen.tsx           # 生成中UI（✓進行 + トリビア）
  MobileToc.tsx               # モバイル用 FAB セクション目次

lib/
  claude.ts                   # Claude API ラッパー（maxRetries: 5 で 529 対応）
  prompts.ts                  # プロンプト定義（raceMeta + 9 sections, sport-specific guidance）
  cache.ts                    # 多層キャッシュ（Upstash > filesystem）
  races.ts                    # 大会シードデータ + sport tints/icons
  race-coords.ts              # 大会の lat/lng（地図用、別ファイルで管理）
  types.ts                    # 型定義
  url.ts                      # BASE URL ヘルパー

lib/*.test.ts                 # Vitest 単体テスト 30件
.github/workflows/ci.yml      # GitHub Actions CI
```

---

## 5. 重要な設計判断

### Claude Haiku 4.5 を選んだ理由
- Sonnet 4.6 比で出力トークン単価約 1/5
- 9セクション構造化日本語生成は Haiku で品質十分と判断
- 1リクエスト約 $0.02-0.05、Sonnet なら $0.15-0.25
- トレードオフ: 文化ニュアンス劣化を受容

### prompt caching + max_uses で API コスト抑制
- `cache_control: { type: 'ephemeral' }` を system prompt に → 同セッション内 90% 割引
- web_search に `max_uses: 5` → 内部検索回数キャップ

### キャッシュ多層化
- 大会情報は数ヶ月単位で変化しない → TTL 30 日
- キー: `SHA-256(レース×出発×競技×パスポート) → 16文字 hex`
- バックエンド優先順位:
  1. **Upstash Redis** (env vars 設定時) → 共有URL本格化
  2. **filesystem** (`.cache/briefings/` local, `/tmp/race-ready/briefings/` Vercel)
- 切替は env var 検出だけ、コードロジックは同じ
- `activeBackendName()` で `/api/health` から確認可能

### SSG vs SSR
- /races/[slug] は `generateStaticParams` で全44ページ事前ビルド
- 個別レースは中身が変わらない → 静的最強
- /briefing/[id] は動的（生成内容ごと違う）

### JSON 出力の堅牢化
- Claude が `<cite>` タグを混入 → 自動 strip
- レスポンス内の JSON は括弧バランス追跡で抽出（コードフェンス/前後テキスト混在に強い）
- 529 (overloaded) は SDK の自動リトライ 5 回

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
- Push / PR で `tsc --noEmit` + `next lint` + `next build` + `vitest run`
- ANTHROPIC_API_KEY はビルド時には不要（dummy で OK）

### ローカル起動
```bash
cp .env.example .env.local
# ANTHROPIC_API_KEY を設定
npm install
npm run dev          # http://localhost:3000
npm test             # 30 tests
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
- `next/og` の ImageResponse は絵文字フォント未搭載 → 絵文字を含む OGP は **空 PNG** になる
- → OGP 内は英字テキストのみで構成

### 日本語パス + Next.js
- `C:\Users\<user>\OneDrive\デスクトップ\rece-ready` で git や fs 系がたまにメッセージ化け
- → 動作には影響なし、英字パスに移すと完全解決（OneDrive 制約で今は据置）

---

## 8. 次にやるなら

### コスト変動なしで効くもの
- **ストリーミング表示**: LoadingScreen の ✓進行は擬似的、本物はマーカー方式で Claude streaming → 3-4h
- **2レース比較**: "Texas vs Cozumel どっち" UI、1日
- **race detail に countdown 統合**: /races/[slug] にも巨大カウントダウン
- **WorldMap を Leaflet に乗り換え**: 現状の react-simple-maps はモバイル操作性が今ひとつ

### コスト変動あり
- **70.3 series 追加**: IRONMAN 70.3 全80大会 → race-coords.ts 拡大
- **マラソン追加**: ahotu.com 参考に 10,000人以上の主要 20-30 大会
- **HYROX 全シーズン**: hyrox.com 公式から拾う

### 信頼性
- **UIコンポーネントテスト**: React Testing Library + happy-dom
- **e2e テスト**: Playwright で main flow 1本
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
