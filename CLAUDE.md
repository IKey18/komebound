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
- **Owner**: IKey18 (GitHub)。コミットは GitHub の noreply アドレスで行う（`git config user.email` に設定済み）

---

## 2. プロダクトの完成度

現在 v0.4.3。変更点は CHANGELOG.md を参照。

### ✅ 動いてる機能
- 9セクション遠征プラン生成（Claude Haiku 5.5 + web_search tool、約60秒で生成、同条件はキャッシュ即時）
- 共有URL（Upstash Redis に30日保存、他人のブラウザでも開ける）
- 生成費用の上限（1日30件・1か月300件・同時3件・IPごと1時間5件、環境変数で変更可、同じ条件の同時依頼は1回だけ生成）。仕様は `docs/COST_CONTROL.md`
- 生成品質の評価（`npm run eval`、12ケース、正解は公式で確認）。使い方は `docs/EVALUATION.md`
- 大会データの検査・取込・見直し（`npm run races`）。仕様は `docs/RACE_DATA_SPEC.md`
- 387大会のレースディレクトリ（ロードマラソン132、トレイル・ウルトラ91、IRONMAN 70.3 54、IRONMAN Full 42、HYROX 34、Challenge 23、その他のトライアスロン11）。`ironman.com` などが自動での閲覧を断っている大会は第三者の情報（`reported`、画面では「要再確認」）。人が公式で確かめる一覧は `docs/RACE_HAND_CHECKS.md`、内訳は `docs/PHASE_7D2_REPORT.md`
- **2大会の比較**（`/compare?a=<slug>&b=<slug>`、`lib/race-compare.ts`）: 記録と渡航情報だけを、状態・確認日・出典つきで並べる（生成しない、優劣は付けない）。入国は日本国籍・日本発。「確認できていません」と「この大会には当てはまりません」を分け、両方とも未確認の項目は節の下に名前だけ出す。アクセスごとに描画する
- 渡航情報（`data/travel/`、71の国・地域）: 入国・税関・保安検査・危険情報を、国籍・期間・出典・確認日つきで持つ。大会ページと結果ページに直接出し、生成にも渡す。仕様は `docs/TRAVEL_DATA_SPEC.md`、点検は `npm run travel`
- **危険レベル**（`lib/danger.ts`）: 開催地がレベル2の大会は、警告つきで載せてプランは作らせない（APIも403）。予約リンクも出さない。レベル3以上は一覧・地図・候補から外れ、ページだけ残る。どれも `data/travel/` のレベルから決まる。一覧に無い大会は開催国を必ず選んでもらい、同じ判定と渡航情報に使う（`raceCountry`）
- 国の渡航情報が無くても大会は載せられる（`lib/countries.ts` の `NAMES_ONLY` に日本語名、大会に `timeZone`）。画面は「まだ確認していません」と外務省へのリンクを出す
- 各レース個別ページ SSG（389 ページ。うち2つは開催終了の案内だけ）= 大会ガイド: 概要、大会の情報（開催日・エントリー・参加費など、記録から直接）、参加条件、渡航の基本、準備タイムライン、時差調整プラン、大会別 OG 画像
- **渡航の基本**（`lib/countries.ts` + `lib/travel.ts`、静的データ・生成しない）: 時差（Intl longOffset で夏時間対応）、成田からの距離・直行便換算、入国条件+公式URL、通貨、電源、緊急番号、通行方向、チップ。出典の無い値は「出典未確認」と表示
- **準備タイムライン**（`lib/prep-timeline.ts`）: レース日から逆算。結果ページでは raceDate から実日付、過去は薄く・次を強調（「今日」はマウント後に取得）
- **時差調整プラン**（`lib/jetlag-plan.ts`）: 東回り=前倒し / 西回り=後ろ倒し、出発前最大3時間、当日の残りずれ。2時間未満のずれでは出さない
- `/sample`: 実際の生成結果（`data/sample-briefing.json`、IRONMAN Vietnam。評価のベースラインから）をプリレンダーし、いまの大会・渡航の記録を添える。E2E と単体テストの固定データは別（`e2e/fixtures/gold-coast.json`）
- ホーム: 使い方 / サンプルプレビュー / 直近開催の大会（月で判定、ISR 1日）/ FAQ（FAQPage JSON-LD）
- SVG 国旗（`components/Flag.tsx`、`public/flags`、`npm run flags` で country-flag-icons から必要分だけコピー）
- Web App Manifest + アプリアイコン（`app/icon.tsx` / `apple-icon.tsx`）
- **インタラクティブ世界地図** (`/races` Map view、react-leaflet + OpenStreetMap タイル)
- レースまでの日数と「次にやること」（`lib/plan-view.ts`。チェックリストと連動）
- 競技別の準備とチェックリスト（`lib/athlete-prep.ts`、localStorage 永続）。先頭に、大会の記録から必携装備と書類を1件ずつ出す。仕様は `docs/ATHLETE_KNOWLEDGE_SPEC.md`
- 当日の動き・移動・宿（19大会）。次の大会の案内が無ければ前回の内容を参考として出す。`docs/PHASE_7F2_REPORT.md`
- PDF 出力（印刷用 CSS）
- シェアバー（X / LINE / URLコピー / Native Share）
- .ics カレンダー追加
- レース履歴（直近5件、localStorage）
- レース入力オートコンプリート（全大会から候補表示）
- ホーム入力例ボタン（IRONMAN Texas / Berlin / HYROX）
- 動的 OGP 画像（Edge runtime、X/LINE シェア時のカード）
- カスタム 404 ページ
- 結果ページの目次（PCは左、スマホは固定タブ＋シート）
- アクセシビリティ: focus-visible リング、skip-to-content リンク、aria-* 整備
- ライト固定のデザインシステム（`DESIGN.md`、フォレスト＋ライム）

### ⚠️ 既知の制限
- **公式ページが検索に出ない**: 2026-12-20 のベースライン（`eval/baselines/2026-12-20-phase7b`、12件で$0.745）は誤り0。ただし公式の大会サイトが検索結果に出たのは12件中1件で、開催日の「不明」3件と出場資格の書き漏れ2件があった（7E で大会データベースの記録を渡して解消）
- **検索で書いた参加条件は正しいとは限らない**: 未確認の参加条件をモデルが検索して書くと、別の大会の規約や裏付けの無い内容が混ざった（UTMB の健康診断書。`docs/PHASE_7E1_REPORT.md` §9）。そのため、確認済みでない条件は検索させず、本文にも書かせない（画面が「未確認」と公式サイトへのリンクを出す）。12件の比較の基準は `eval/baselines/2026-12-22-phase7e1-all`（12件で$0.759、12件とも生成。指示文はこのあと条件の部分だけ変え、`2026-12-22-phase7e1-confirmed-only` の3件で確認）。指示文やモデルを変えたら、これと比べる
- **渡航情報の鮮度**: 変更検知は手動。`npm run travel review` で期限の来た項目を確かめる。危険情報は30日で「要再確認」に変わる。電源・チップは全件が出典なし
- **Upstash の障害と復旧**（2026-12）: Upstash 側で DB が削除され、共有URL・キャッシュ・レート制限が止まった（ログは `getaddrinfo ENOTFOUND`）。2026-12-17 に東京リージョンで新しい DB を作り、Vercel の `UPSTASH_REDIS_REST_URL` / `_TOKEN` を差し替えて接続は復旧（`/api/health` が `cacheReachable:true`）。Redis 障害時のレート制限は通す（fail-open）。費用の上限は Anthropic の利用上限で守る

---

## 3. 技術スタック

| Layer | Tech |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Lang | TypeScript (strict) |
| Style | Tailwind CSS（標準色を無効化し、`globals.css` のトークンだけを使う。`DESIGN.md`） |
| AI | Anthropic Claude Haiku 5.5 (`claude-haiku-5-5`) + `web_search_20250305` + prompt caching, `@anthropic-ai/sdk` 0.95 |
| Cache / Rate limit | Upstash Redis (REST API) → filesystem fallback / `@upstash/ratelimit` |
| Map | react-leaflet 5 + Leaflet, OpenStreetMap タイル (API key 不要) |
| OG画像 | next/og (Edge runtime) |
| Testing | Vitest |
| Deploy | Vercel + Vercel Analytics |
| CI | GitHub Actions (typecheck + lint + build + test) |

---

## 4. ディレクトリ構成

```
app/
  page.tsx                    # ホーム（見出しと写真 + 入力フォーム + 次の大会 + 使い方とサンプル + FAQ）
  layout.tsx                  # 全体レイアウト + ヘッダー + フッター
  globals.css                 # デザイントークン, 地図, print CSS, focus ring
  not-found.tsx               # カスタム 404
  opengraph-image.tsx         # 動的 OGP 画像 (Edge runtime)
  sitemap.ts / robots.ts      # SEO
  about/page.tsx              # 開発ストーリー + 技術スタック + Architecture Highlights
  races/page.tsx              # レースディレクトリ（一覧/地図 + 絞り込み）
  races/[slug]/page.tsx       # 個別レースページ (SSG)
  compare/page.tsx            # 2大会の比較（動的）
  briefing/[id]/page.tsx      # 生成結果ページ wrapper
  api/generate/route.ts       # POST: プラン生成 (Anthropic SDK)
  api/briefing/[id]/route.ts  # GET: ID指定で取得（共有URL用）
  api/health/route.ts         # ヘルスチェック + cache backend 表示

components/
  InputForm.tsx               # 入力 + オートコンプリート + 例ボタン + prefill インジケーター
  RaceCombobox.tsx            # 大会名の入力と候補（ホームと比較で共用）
  ComparePicker.tsx / RaceComparison.tsx  # 比較する大会の選択 / 比較の表
  BriefingClient.tsx          # 結果ページ クライアント側ロジック（履歴保存 + フォールバック）
  BriefingReport.tsx          # 結果ページ メインUI（概要 → 準備 → 渡航 → 現地）
  PlanSection.tsx             # プランの1項目。閉じても DOM に残し、印刷には全文を出す
  PlanNav.tsx                 # 目次（PC は左、スマホは固定タブ + シート）
  NextStep.tsx                # 次にやること（完了にするとチェックリストに反映）
  CriticalInfo.tsx            # 優先して確認すること（先頭に、記録から出す「大会の参加条件」）
  RecordFact.tsx              # 記録の事実1件（状態・確認日・出典）と条件の一覧。結果ページと大会ページで共用
  RaceDetails.tsx             # 大会ページの「大会の情報」。開催日・エントリー・参加費・コース・気温・空港を記録から出す
  DangerNotice.tsx            # 危険レベル2以上の警告（大会ページ・入力欄・プラン）
  RaceConditions.tsx          # 大会ページの「大会の参加条件」。ビルド後も開いた日で古さを計算し直す
  SourceChips.tsx             # 出典リンク（safeHttpUrl を通ったものだけ表示）
  PracticalInfo.tsx           # 現地での移動・支払い・通信（渡航情報から）
  AppList.tsx                 # 現地アプリの一覧（Store 検索リンク）
  RaceFeature.tsx             # ホームの写真付き大会
  RaceList.tsx                # /races 検索・並び順・一覧/地図。条件は URL に保存
  RaceFilters.tsx             # 種目・地域・開催月（PC の左欄とスマホのシートで共用）
  RaceRow.tsx                 # /races の1行
  RacesLink.tsx               # 直前の条件つきで /races に戻るリンク
  WorldMap.tsx / WorldMapInner.tsx  # 地図（Leaflet は window 必須なので dynamic ssr:false）
  Checklist.tsx               # スポーツ別チェックリスト
  ShareBar.tsx                # シェア + PDF
  AddToCalendarButton.tsx     # .ics ダウンロード
  QuickLinks.tsx              # フライト/ホテル/eSIM アフィリ動線
  RecentPlans.tsx             # 履歴
  LoadingScreen.tsx           # 生成中UI（NDJSON の実イベントで 検索中/整理中/作成中 + 9項目グリッド）
  TravelRules.tsx             # 入国・税関・保安検査・乗り継ぎ・危険情報を1件ずつ、状態と出典つきで
  RaceTravelRules.tsx         # 大会ページ用。開いた日で古さを計算し直す
  TravelEssentials.tsx        # 渡航の基本（サーバーでも描画可。日本発・日本国籍以外では該当項目を隠す）
  PrepTimeline.tsx            # 準備タイムライン（段階別。進み具合は親から渡す）
  JetLagPlan.tsx              # 時差調整プラン
  SectionHeading.tsx / Flag.tsx
  SiteNav.tsx / SiteFooter.tsx  # 共通ヘッダーのナビ・フッター
  ui/                         # Icon（自作SVG）, Logo, Sheet（下から開くパネル）, styles.ts（button / field / toggle / card などのクラス定義）

lib/
  claude.ts                   # Claude 呼び出し（大会の記録を引いて指示文へ、プランにも保存, pause_turn 再開, refusal/max_tokens → GenerationError, client 注入可）
  prompts.ts                  # プロンプト定義（今日の日付, 大会データベースの記録, raceMeta + 9 sections + apps.items, 競技別指示）
  briefing-parse.ts           # 出力テキストから JSON 抽出 → 検証・正規化（URL/enum/日付/欠損セクション）
  briefing-input.ts           # リクエスト body の検証とサニタイズ（ルートで1回だけ）
  safe-url.ts                 # http(s) 以外の URL を落とす
  cache.ts                    # プランの保存（乱数のID）と、条件からの検索。Upstash > filesystem, ID 形式検証
  generation-limits.ts        # 生成の上限。環境変数と既定値
  generation-budget.ts        # 枠の予約、重複生成の防止、日・月の記録（Redis / メモリ）
  generation-cost.ts          # 料金表と費用の計算。モデルを変えたら単価を足す
  rate-limit.ts               # IP 単位の制限（Redis 無しなら素通し、障害時は reject）
  redis.ts                    # Upstash クライアント（4秒で打ち切り。cache・budget・rate-limit で共用）
  races.ts                    # 大会一覧（data/race-index.json を読むだけ。手で足さない）
  race-data/                  # 大会データの型 schema / 確かさと鮮度 facts / 生成に渡す形 context / その文章 prompt / load
  countries.ts                # 国別の短い一覧（data/travel-index.json を読むだけ）
  travel-data/                # 渡航情報の型 schema / 国籍・期間・鮮度 facts / 選んで渡す形 context / その文章 prompt / load
  travel-facts.ts             # 画面が渡航情報から直接出すもの：渡航日での有効・失効、入国の要約、開催地の危険情報（React なし）
  travel.ts                   # raceTimeZone / hoursFromJapan / greatCircleKm / jetLag / raceTravel / findRaceByName
  prep-timeline.ts / jetlag-plan.ts
  race-check.ts               # 検索結果と大会データの突き合わせ（開催地・開催月・終了）、公式リンクの選び方（React なし）
  race-facts.ts               # 結果画面が記録から直接出すもの：参加条件、開催日・エントリー（記録が優先、食い違いは知らせる）、開いた日での古さ（React なし）
  race-compare.ts             # 2大会の比較の中身（React なし）
  danger.ts                   # 開催地の危険レベルと、掲載・プラン作成の可否
  danger-name.ts              # 一覧に無い大会を、名前と開催地から判定（見つからない＝安全、ではない）
  athlete-prep.ts             # 競技別の一般的な準備（大会の決まりは書かない）
  day.ts                      # 日付の検証・曜日の計算・日本の今日
  co2.ts                      # CO2カートリッジの案内と出典
  plan-view.ts                # 未確認の検出・出典の分類・優先事項・次にやること（React なし）
  checklist.ts                # チェック項目 + useChecklist（localStorage `checklist_<id>`、サーバーには送らない）
  race-filter.ts              # 検索・絞り込み・並び替え・URL の読み書き（React なし）
  race-places.ts              # 国名・開催地の日本語表記
  source-kind.ts              # 公的機関のドメインの判定（plan-view と race-data で共用）
  photos.ts                   # 写真（Unsplash）と出典。撮影地を確認できたものだけ
  upcoming.ts                 # ホームに出す「次の大会」の選び方
  sample.ts / text.ts         # サンプルプラン / previewLine / plainTitle（server でも使えるよう client ファイルから分離）
  types.ts                    # 型定義 + SPORTS / SECTION_TITLES などの定数
  url.ts                      # BASE URL ヘルパー（layout の metadataBase で使用）

data/travel/<iso2>.json       # 渡航情報の正本。travel-areas.json（シェンゲン・EU共通）、travel-security.json（出発国の保安検査）、travel-index.json（自動生成）
travel-tools/                 # 渡航情報の検査・見直し・一覧作り（npm run travel）
data/races/<id>.json          # 大会データの正本。1大会1ファイル（出典・確認日・開催年つき）
data/race-index.json          # 画面用の一覧。race-photos.json とともに npm run races build が作る
race-tools/                   # 大会データの検査・取込・見直し・リンク確認（npm run races）。アプリからは読まない

eval/                         # 品質の評価: cases（正解）/ metrics / score / report / cli。baselines はコミットし、runs はしない

lib/**/*.test.ts, race-tools, travel-tools  # Vitest 単体テスト 633件（生成ループは偽クライアントで検証）
e2e/*.spec.ts                 # Playwright E2E 166件（desktop + Pixel 7、axe WCAG 2.2 AA、生成はブラウザ内スタブ、別TZでのハイドレーション、横スクロール検査）
.github/workflows/ci.yml      # GitHub Actions CI
```

---

## 5. 重要な設計判断

### Claude Haiku を選んだ理由（現在 Haiku 5.5）
- 調べた内容を構造化日本語にまとめる作業で、深い推論は要らない。ユーザーはコストに敏感
- Haiku 5.5 はトークン単価が 4.5 の約1/10。費用の大半は Web 検索料（最大5回）
- Haiku 5.5 移行で変わった点: adaptive thinking がデフォルトONで max_tokens を消費（16000 に。Phase 7E.1 で UTMB が超えたため 24000 に）、`effort` を明示（medium）、temperature/prefill は 400、`refusal` 停止がある（Haiku はサーバー側 fallback なし）
- dynamic filtering 付きの `web_search_20260209` は Haiku では使えない → `web_search_20250305` のまま

### prompt caching + max_uses で API コスト抑制
- `cache_control: { type: 'ephemeral' }` を system prompt に。Haiku 4.5 は最小 4096 トークンで実は効いていなかった、5.5 は 512 で有効
- 今日の日付はシステムプロンプトではなくユーザーメッセージ側に置く（キャッシュの prefix を壊さないため）
- web_search に `max_uses: 5` → 内部検索回数キャップ

### セキュリティ
- AI 出力の URL は `safeHttpUrl` で http(s) のみ（生成時 `briefing-parse.ts` + 表示時 `SourceChips` / `BriefingReport` の二重）。React 18 は `javascript:` href を描画するので、共有 URL 経由の保存型 XSS 対策
- `/api/generate` の順番: 保存済みを返す → 同じ条件が作成中なら待つ → IP の制限 → 日・月・同時の枠を予約 → 生成。数えるのは生成の前
- **Redis 障害時は新規作成を止める**（fail closed）。数えられず、保存も再利用もできないため。Vercel で Redis が未設定のときも同じ
- 共有 URL の ID は 128ビットの乱数（32桁の16進）。条件のハッシュを ID や URL に使わない（条件を知っている人が計算できてしまう）。2026-12-18 より前の16桁の ID も期限まで開ける
- ID の形式が違うものはストレージに渡さない（filesystem backend のパストラバーサル対策）
- プランは共有リンクで開く人向け。`noindex` と `X-Robots-Tag` は検索結果に載せないための依頼で、アクセス制御ではない
- 存在しないプランは 404（`app/briefing/[id]/not-found.tsx` が、ブラウザの控えがあれば表示する）。セキュリティヘッダーは `next.config.mjs`

### キャッシュ多層化
- 大会情報は数ヶ月単位で変化しない → TTL 30 日
- `briefing:<乱数ID>` にプラン、`conditions:<SHA-256(PLAN_VERSION×レース×出発×競技×パスポート×大会と渡航情報の記録の版)>` に ID を保存する。大会の記録が変われば（ファイルの修正、確認から日が経った）同じ条件でも作り直す。プロンプトや規則の誤りを直して、古いプランを使い回したくないときは `PLAN_VERSION` を上げる（古い共有URLは残る）
- 出発予定日は、プロンプト・キー・保存内容のどれにも入れない（プランは他人と共用）。API の応答にだけ本人の日付を付け、画面側で大会日と突き合わせる
- バックエンド優先順位:
  1. **Upstash Redis** (env vars 設定時) → 共有URL本格化
  2. **filesystem** (`.cache/briefings/` local, `/tmp/komebound/briefings/` Vercel)
- 切替は env var 検出だけ、コードロジックは同じ
- `activeBackendName()` で `/api/health` から確認可能
- 読み取りは `cacheLookupById` が found / missing / unavailable を返す。`/api/briefing/[id]` は unavailable を 503 にし、結果ページは「一時的に開けません」を出す（404 と混ぜない）
- ブラウザ側: 開いたプランは `lib/plan-store.ts` が localStorage に本体ごと最大5件保存（`komebound_history` + `komebound_plan_<id>`）。結果ページは sessionStorage → localStorage → API の順に探す
- `vercel.json` の Cron が毎日 03:00 JST に `/api/health` を叩く（Redis に ping）

### SSG vs SSR
- /races は全大会を静的 HTML に含む（Suspense の fallback が無条件の `RaceBrowser`）。URL の条件はブラウザで反映
- 大会の追加・修正は `docs/RACE_DATA_SPEC.md` に従い、`data/races/` と `npm run races` で行う。`race-index.json` は手で直さない（ずれるとテストが失敗）
- 大会データで調べていない項目は書かない。公式で「無い」と確かめたときだけ `none`。`ironman.com`・`hyrox.com`・`comrades.com` は robots.txt が自動取得を断っているので、人がブラウザで読む
- /races/[slug] は `generateStaticParams` で全389ページ事前ビルド
- 開催が終わった大会は消さず `ended` を付ける（URL を残すため）。一覧・地図・候補・件数・サイトマップは `ACTIVE_RACES`、ページと大会名の照合は `RACES` を使う
- 個別レースは中身が変わらない → 静的最強
- /briefing/[id] は動的（生成内容ごと違う）

### JSON 出力の堅牢化
- Claude が `<cite>` タグを混入 → 自動 strip
- 出力テキストから `sections` を持つ最初の JSON を抽出（検索中の前置き文や別の `{}` を飛ばす）
- 大会データと検索結果が食い違うときは `lib/race-check.ts` が判定。どちらも無条件には優先せず、画面で知らせて、開催地に依存する情報と予約リンクを止める
- 大会データベースの記録（プランに保存した `raceRecord`）の確認済みの開催日・エントリー・参加条件は、`lib/race-facts.ts` が文章とは別に画面へ出す。検索の値で上書きしない（違えば両方を示す）。確認期限を過ぎたものは開いた日に「要再確認」へ落とす
- 日付は `lib/day.ts` で検証。曜日はモデルに書かせず計算する。過ぎた `raceDate` は `lastRaceDate`（前回）に回す
- `normalizeBriefing` で検証・正規化。欠けたセクションはプレースホルダ、全部空なら拒否してキャッシュしない
- `pause_turn` は assistant の content をそのまま積んで再送（最大3回）
- Structured Outputs（`output_config.format`）は web search の citations と併用不可（400）なので使わない
- 529 (overloaded) は SDK の自動リトライ 5 回。エラーは SDK の型付き例外で判定

### デザイン
- 見た目のルールは `DESIGN.md`。画面を変える前に読む
- Tailwind の標準色・`rounded-xl` などは無効（書いても CSS が出ない）。`lib/design-tokens.test.ts` が検出する
- 画面に絵文字を使わない。保存済みプランの見出しの絵文字は `plainTitle()` で表示時に外す（プロンプト側の `SECTION_TITLES` は変えない）

---

## 6. デプロイ・運用

### Vercel
- Project: `komebound`
- Connected GitHub: `IKey18/komebound`
- Custom domain なし、`komebound.vercel.app` 使用
- 環境変数 (Production + Preview):
  - `ANTHROPIC_API_KEY` (Anthropic Console 発行)
  - `NEXT_PUBLIC_APP_URL=https://komebound.vercel.app`
  - `UPSTASH_REDIS_REST_URL` (Upstash)
  - `UPSTASH_REDIS_REST_TOKEN` (Upstash)

### Upstash Redis
- DB: 2026-12-17 に作り直し（旧 `komebound` は削除済み）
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
npm test             # 633 tests（ネットワーク不要）
npm run test:e2e     # 要 npm run build。166 E2E（API 不要）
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
- → git config を repo owner（IKey18 の noreply アドレス）に統一して解決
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
- 以前は絵文字入り OGP が空 PNG になった。v0.4.0 の大会別 OG では日本語も描画されることを確認済み（本番 /opengraph-image も日本語表示）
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
- 日本語を含むフォルダでは git や fs 系がたまにメッセージ化け
- → 動作には影響なし、英字パスに移すと完全解決（OneDrive 制約で今は据置）

---

## 8. 次にやるなら

### コスト変動なしで効くもの
- **生成の中止ボタン**: 作成中に条件の間違いに気づいても戻れない。サーバー側の生成は止まらないため、費用の扱いを先に決める
- **フライト時刻つき時差調整**: 出発・到着時刻から機内で寝るべき時間帯を出す

### コスト変動あり
- **参加費・ウェットスーツなどの実用情報を埋める**: 記録率は `docs/PHASE_7D2_REPORT.md` の5

### 信頼性
- **Sentry / Logflare 連携**: 本番エラー追跡

---

## 9. 開発フローのコンベンション

- ブランチ: 現状 main 直 push が多い。今後 feature branch + PR 推奨
- コミットメッセージ: 英語、imperative mood 推奨（"Add X" / "Fix Y" / "Refactor Z"）
- ファイル命名: PascalCase コンポーネント、kebab-case URL slug、camelCase 変数
- import: `@/` alias で project root 起点
- console.log: 本番コードでは使わない。例外は `console.info` の1行だけ（`event: "generation"`。生成1件の時間・トークン数・費用。大会名やIPアドレスは書かない）
- 指示文・モデル・検索回数を変えると `eval/eval.test.ts` が失敗する。`PLAN_VERSION` を上げるか決め、変更の前後を `npm run eval compare` で比べてから値を更新する

---

## 10. 背景

開発者自身が **IRONMAN Vietnam Danang** への遠征を計画したとき、ビザ・バイク輸送・カーボローディング店・配車アプリの情報を、いくつもの別々のサイトから集めていた。
旅行系サービスは観光客向けで、アスリート視点（「Tesco が徒歩5分」「JAL のバイク輸送 ¥20,000」みたいな粒度）が抜けていた。
だったら作ろうと思った。それが KomeBound の始まり。

この背景は About ページと README にも書いている。README は採用担当者が数分で読む長さに保ち、技術判断の詳しい説明は `docs/ENGINEERING.md` に書く。

---

## 11. 連絡先・参考URL

- Live: https://komebound.vercel.app
- Repo: https://github.com/IKey18/komebound
- Anthropic Console: https://console.anthropic.com
- Upstash Console: https://console.upstash.com
