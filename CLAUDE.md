# RaceReady — CLAUDE.md

このファイルはClaude Codeがプロジェクトを把握するための設計書。
開発を始める前に必ず読むこと。

---

## 1. プロジェクト概要

**RaceReady** — 海外レース遠征する持久系アスリート向けの、AI統合ブリーフィングWebアプリ。

レース名と出発地・パスポートを入力すると、ビザ・移動・食事・天気・機材輸送・通貨・現地情報を**1ページの統合レポート**として生成する。

**ターゲットユーザー：**
- 海外トライアスロン（70.3、IRONMAN）に出る人
- 海外マラソン（メジャー大会・海外開催レース）に出る人
- HYROX海外大会に出る人
- ウルトラマラソン海外遠征する人

**競合との差別化：**
- TrainingPeaks等：練習プラン特化、遠征準備はカバーしない
- ビザチェッカー系：ビザだけ、生活情報なし
- Globally Based等の汎用旅行AI：観光客向け、レース特化情報なし
- **RaceReadyは「持久系アスリートの海外遠征準備」に特化**

---

## 2. なぜこれを作るのか（就活ストーリー用）

開発者自身がトライアスロン遠征（IRONMAN Vietnam Danang 2027等）を予定しており、遠征準備で「バイク輸送ルール」「カーボローディング食を探す」「時差対応」など複数サイトを行き来する必要があり非効率だった。AIで一発生成できれば自分も使うし、同じ悩みを持つアスリートにも価値がある。

---

## 3. MVP機能仕様

### 入力フォーム
- **レース名 or 開催地**（テキスト入力、自由記述）
  - 例：「IRONMAN Vietnam Danang 2027」「ベルリンマラソン」「HYROX Singapore」
- **出発国・都市**（選択 or 入力）
- **競技種目**（選択）：トライアスロン / マラソン / HYROX / ウルトラマラソン / その他
- **パスポート国籍**（選択）
- **(任意) 出発予定日**

### 出力：1ページの統合ブリーフィング

Claude APIが以下の9セクションを生成する：

1. 🛂 **ビザ・入国情報** — パスポート別の要否、申請方法、所要日数
2. ✈️ **フライト・空港移動** — おすすめ航空会社、空港から会場までの手段
3. 🏨 **宿泊エリア** — 会場近くで便利なエリア、価格帯
4. 🍝 **レース前後の食事** — カーボローディング対応店、コンビニ・スーパー
5. 🌡️ **気候・天候** — 開催時期の平均気温・湿度、対策
6. 🚴 **機材輸送** — 種目別の機材輸送方法（バイク・ランギア等）
7. 💰 **通貨・決済** — 現地通貨、おすすめのカード・キャッシング戦略
8. ⚠️ **注意事項** — 法律（持ち込み禁止物等）、治安、衛生
9. 📱 **必須現地アプリ** — 配車・地図・翻訳・決済アプリ

### UI構造
- トップページ：入力フォーム
- 生成中画面：プログレスバー＋広告枠（後で実装）
- 結果画面：9セクションをカード形式で表示、PDF保存・シェア可能

---

## 4. 技術スタック

| レイヤー | 選定 | 理由 |
|---------|------|------|
| Frontend | **Next.js 14 (App Router)** + TypeScript + Tailwind CSS | Vercel即デプロイ、SEO対応 |
| Backend | **Next.js API Routes** | Python不要、フルスタックTS |
| AI | **Claude API (claude-sonnet-4-20250514)** | 文章生成と検索ツールの統合 |
| Web検索 | **Claude API内蔵のweb_searchツール** | 最新情報取得 |
| PDF出力 | **jsPDF** + html2canvas | クライアント側で完結 |
| i18n | **next-intl** | 将来の多言語化対応 |
| Hosting | **Vercel** | 無料枠、CDN自動 |
| DB | **なし（MVP）** | 将来Supabase or Vercel Postgres |
| 解析 | **Vercel Analytics** | 無料 |

---

## 5. ディレクトリ構成

```
race-ready/
├── CLAUDE.md                       # このファイル
├── README.md
├── .env.local
├── next.config.js
├── tailwind.config.ts
├── package.json
│
├── app/
│   ├── layout.tsx                  # ルートレイアウト
│   ├── page.tsx                    # トップ：入力フォーム
│   ├── globals.css
│   ├── briefing/
│   │   └── [id]/
│   │       └── page.tsx            # 結果ページ
│   ├── api/
│   │   └── generate/
│   │       └── route.ts            # POST /api/generate
│   ├── about/
│   │   └── page.tsx
│   └── terms/
│       └── page.tsx
│
├── components/
│   ├── InputForm.tsx
│   ├── LoadingScreen.tsx
│   ├── BriefingReport.tsx
│   ├── SectionCard.tsx
│   ├── ShareButtons.tsx
│   ├── DownloadButton.tsx
│   └── ui/
│
├── lib/
│   ├── claude.ts                   # Claude APIクライアント
│   ├── prompts.ts                  # プロンプトテンプレート
│   ├── types.ts                    # TypeScript型定義
│   └── utils.ts
│
└── public/
    └── og-image.png
```

---

## 6. API設計

### POST `/api/generate`

**Request:**
```json
{
  "raceName": "IRONMAN Vietnam Danang 2027",
  "departureCountry": "Japan",
  "departureCity": "Tokyo",
  "sport": "triathlon",
  "passportCountry": "Japan",
  "travelDate": "2027-05-10"
}
```

**Response:**
```json
{
  "status": "success",
  "briefing": {
    "raceName": "IRONMAN Vietnam Danang 2027",
    "generatedAt": "2026-05-12T08:00:00Z",
    "sections": {
      "visa": { "title": "ビザ・入国", "content": "...", "sources": [...] },
      "flight": { "title": "フライト・空港移動", "content": "...", "sources": [...] },
      "accommodation": { "title": "宿泊エリア", "content": "...", "sources": [...] },
      "food": { "title": "レース前後の食事", "content": "...", "sources": [...] },
      "weather": { "title": "気候・天候", "content": "...", "sources": [...] },
      "equipment": { "title": "機材輸送", "content": "...", "sources": [...] },
      "currency": { "title": "通貨・決済", "content": "...", "sources": [...] },
      "safety": { "title": "注意事項", "content": "...", "sources": [...] },
      "apps": { "title": "必須現地アプリ", "content": "...", "sources": [...] }
    }
  }
}
```

---

## 7. Claude API実装方針（lib/claude.ts）

```typescript
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function generateBriefing(input: BriefingInput) {
  const prompt = buildBriefingPrompt(input);
  
  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 8000,
    tools: [
      {
        type: 'web_search_20250305',
        name: 'web_search',
      },
    ],
    messages: [{ role: 'user', content: prompt }],
  });
  
  return parseBriefingResponse(message);
}
```

### プロンプト設計の方針

- レース情報・出発地・パスポート国籍を明示
- 9セクションをJSON形式で返すよう指示
- 各セクションに **content（本文）** と **sources（情報源URL）** を含める
- Web検索ツールを使って最新情報を取得させる
- 日本語で出力（v1）、将来的に多言語化

---

## 8. 環境変数

```env
# .env.local
ANTHROPIC_API_KEY=your_key_here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 9. 開発フェーズ

### Phase 1: コア動作（最初の1週間）
- [ ] Next.jsプロジェクト初期化
- [ ] 入力フォーム（components/InputForm.tsx）
- [ ] Claude API連携（lib/claude.ts、API Route）
- [ ] 9セクション生成のプロンプト調整
- [ ] 結果画面（components/BriefingReport.tsx）
- [ ] **動くデモを作る**

### Phase 2: UX改善（次の1週間）
- [ ] LoadingScreen（プログレス・広告枠）
- [ ] PDF出力（jsPDF）
- [ ] シェアボタン（X・LINE・URLコピー）
- [ ] ソース表示
- [ ] レスポンシブ対応

### Phase 3: 公開準備
- [ ] 利用規約・免責事項
- [ ] About ページ
- [ ] OGP画像
- [ ] Vercel デプロイ
- [ ] Vercel Analytics
- [ ] Twitter/Threadsで告知

### Phase 4: マネタイズ
- [ ] Airalo eSIM アフィリエイト
- [ ] 旅行保険アフィリ
- [ ] バイク輸送業者アフィリ
- [ ] Booking.com アフィリエイト
- [ ] Google AdSense（PV増えてから）

### Phase 5: 拡張（将来）
- [ ] 多言語化（英語版）
- [ ] レース DB（キャッシュ）
- [ ] バイク輸送ルール特化機能
- [ ] レース前後の食事プラン特化機能
- [ ] ユーザーレビュー機能

---

## 10. 重要な注意事項

1. **生成内容は参考情報**であることを明記。ビザ等は必ず公式サイトで確認するよう注意書きを出力に含める。
2. **Claude APIのコスト管理**：1リクエスト約$0.05-0.15想定。MVP段階なら問題なし。
3. **Web検索の使用**：必ず最新情報を取得するためweb_searchツールを使う。
4. **ユーザー入力のサニタイズ**：プロンプトインジェクション対策。
5. **レート制限**：将来的にIP単位で制限。
6. **エラーハンドリング**：Claude APIエラー時のフォールバック表示。

---

## 11. 最初にやること（Claude Codeへの指示）

```
CLAUDE.mdを読みました。Phase 1から開始します。

まず以下を実行してください：
1. Next.js 14 + TypeScript + Tailwind CSS でプロジェクト初期化
2. @anthropic-ai/sdk をインストール
3. components/InputForm.tsx を作成
4. app/api/generate/route.ts を作成
5. lib/prompts.ts に9セクション生成用プロンプトを書く
6. app/briefing/[id]/page.tsx に結果表示画面を作成

完了したら確認用に実際に動かしてみてください。
```

---

## 12. プロジェクトの哲学

- **「狭く・深く」**：トライアスリート/マラソンランナーの遠征準備に特化
- **「正確さより統合性」**：個別情報は既存サービスにある。価値は「全部1ページに集約」
- **「個人開発の現実」**：完璧を目指さない。動くものを早く出して、フィードバックで改善
- **「就活アピール」**：技術力ではなく**思考プロセスと完成度**で評価される設計
