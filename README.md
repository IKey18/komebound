# KomeBound — 海外レース遠征プラン

> 海外トライアスロン・マラソンの遠征準備を、レース名を入力するだけで1ページに集約する Webアプリ。

ビザ・移動・食事・天気・機材輸送・通貨・現地アプリまで、持久系アスリートが遠征で本当に必要な情報を Claude API + Web Search で生成。観光客向けの情報ではなく、IRONMAN を完走するためのインテルに特化。

**Live**: https://komebound.vercel.app
> 「Kome（米）」 = カーボローディングと日本のアイデンティティ。「Bound」 = レースへ向かう。日本人エンデュランスアスリートの世界遠征を後押しするツール。

---

## なぜ作ったか

自分が IRONMAN Vietnam Danang への遠征を計画したとき、ビザ要否・バイクの航空輸送ルール・カーボローディングできる店・現地配車アプリ——を別々のサイトで集めるのに何時間もかかった。旅行系サービスは観光客向けで、アスリート視点の情報が抜けていた。

「Tesco が徒歩5分」「JAL のバイク輸送は ¥20,000 前後」みたいな、走る人にしか刺さらない粒度を1ページに集約したかった。

---

## 機能

- 🛂 **9セクション統合レポート**：ビザ / フライト / 宿泊 / 食事 / 気候 / 機材輸送 / 通貨 / 注意事項 / 現地アプリ
- 🏁 **44大会の Race Directory**：IRONMAN Full Distance 全大会、World Marathon Majors、UTMB、HYROX
- ✅ **遠征チェックリスト**：スポーツ別 45項目以上、ローカル永続化
- 📄 **PDF 出力**：印刷用 CSS で綺麗な PDF をブラウザだけで生成
- 🔗 **Quick Links**：フライト・ホテル・eSIM 検索を1クリック導線
- 📱 **シェアバー**：X / LINE / クリップボード対応
- 🗂️ **履歴**：直近5件のプランを再アクセス

---

## 技術スタック

| Layer | Tech |
|---|---|
| Frontend | Next.js 14 (App Router) / TypeScript / Tailwind CSS |
| AI / Search | Claude API (Haiku 4.5) / Web Search Tool / Prompt Caching |
| Backend | Next.js API Routes / Server-Side Cache (filesystem) |
| Rendering | SSG (44 race pages) + Dynamic API + Client State |
| Infra | Vercel / Vercel Analytics |

---

## アーキテクチャのこだわり

- **コスト最適化**：Claude Haiku 4.5 + `max_uses: 5` で web_search 呼び出し抑制、`prompt caching` で固定システムプロンプトをキャッシュ
- **キャッシュ**：SHA-256 ベースのサーバーキャッシュで同条件の再生成を排除（同じ大会×出発地×パスポートなら API 再呼び出しなし）
- **SEO**：`generateStaticParams` で全 44 大会ページを SSG、`sitemap.ts` / `robots.ts` 自動生成、各レースに OG metadata
- **共有URL**：`sessionStorage` 優先、なければサーバー側 ID キャッシュにフォールバック
- **JSON 安定性**：堅牢な括弧バランス抽出 + `<cite>` タグ等の自動除去でパース失敗を回避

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
  page.tsx              # ホーム（入力フォーム）
  about/page.tsx        # 開発ストーリー + 技術詳細
  races/page.tsx        # レースディレクトリ（検索・フィルタ）
  races/[slug]/page.tsx # 個別レースページ（SSG）
  briefing/[id]/page.tsx# 生成結果
  api/generate/         # POST: 遠征プラン生成
  api/briefing/[id]/    # GET: ID指定で取得
  sitemap.ts / robots.ts

components/
  InputForm.tsx         # 入力 + オートコンプリート
  RaceCard.tsx          # ディレクトリカード
  BriefingReport.tsx    # 結果ページ（フェーズ別構造化）
  SectionCard.tsx       # 折りたたみ式セクション
  Checklist.tsx         # スポーツ別チェックリスト
  ShareBar.tsx          # シェア + PDF
  ...

lib/
  claude.ts             # Claude API ラッパー
  prompts.ts            # プロンプト定義
  cache.ts              # サーバーキャッシュ
  races.ts              # 大会シードデータ
  types.ts              # 型定義
```

---

## ライセンス

個人プロジェクト・ポートフォリオ用途。生成された情報は参考情報であり、ビザ等の重要事項は必ず公式機関でご確認ください。
