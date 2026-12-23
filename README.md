# KomeBound — 海外レース遠征プラン

[![Live](https://img.shields.io/badge/Live-komebound.vercel.app-a3e635?style=flat-square)](https://komebound.vercel.app)
[![CI](https://github.com/IKey18/komebound/actions/workflows/ci.yml/badge.svg)](https://github.com/IKey18/komebound/actions/workflows/ci.yml)
[![Next.js](https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)

> 海外のトライアスロン・マラソンに出る人のための、遠征準備をまとめる Web アプリ。

大会名を入れると、ビザ・移動・宿・食事・気候・機材輸送などをウェブで調べ、約60秒で1ページの遠征プランにする。387大会のガイドと、71の国・地域の渡航情報も持っている。

**まず見るなら**（どれも待ち時間なし）

- [サンプルプラン](https://komebound.vercel.app/sample) — IRONMAN Vietnam の実際の生成結果
- [大会ガイド](https://komebound.vercel.app/races/berlin-marathon) — 確認日と出典つきの大会情報、時差調整、準備の日程
- [2大会の比較](https://komebound.vercel.app/compare?a=berlin-marathon&b=chicago-marathon)

![ホーム](docs/screenshots/home.png)

## なぜ作ったか

自分が **IRONMAN Vietnam（ダナン）** への遠征を計画したとき、ビザの要否、バイクを飛行機に預ける料金、カーボローディングできる店、現地の配車アプリを、いくつもの別々のサイトで調べることになった。旅行サービスは観光客向けで、競技者が知りたい粒度の情報は1か所に揃っていなかった。それを1ページにまとめたくて作った。

名前は「Kome（米）」= 日本のカーボローディング ×「Bound」= レースへ向かう。

## 見どころ

1. **AI に任せる情報と、任せない情報を分けた** — 入国条件や開催日は、間違えると出走できない。これらは生成させず、出典・確認日つきの記録から直接出す。期限を過ぎた記録は、自動で「要再確認」に変わる。→ [詳細](docs/ENGINEERING.md#確かめた事実だけを確認済みと言う)
2. **出力の品質を測って直した** — 正解を公式サイトで確かめた12ケースで採点する。開催日の「不明」は、大会の記録を渡す前の3件から0件になった。モデルに検索で補わせた参加条件に別大会の規約が混ざることも、この評価で見つけて止めた。→ [詳細](docs/EVALUATION.md)
3. **本番障害から直した** — 共有データの保存先が消えたとき、画面は「URLが間違っている」と読める表示だった。障害と「存在しない」を区別し、自分のプランは端末から開けるようにした。→ [詳細](docs/ENGINEERING.md#キャッシュ戦略upstash-redis--filesystem-フォールバック)
4. **公開しても費用が決まった範囲に収まる** — 1日・1か月・同時・IP ごとの上限を、生成の前に予約する。同じ条件の同時依頼は1回だけ作る。数えられないときは作らない。→ [詳細](docs/COST_CONTROL.md)
5. **待ち時間を本物の進捗にした** — 約60秒の間、実際に走った検索と書き始めた項目をストリーミングで見せる。→ [詳細](docs/ENGINEERING.md#待ち時間60秒を本物の進捗で見せるndjson-ストリーミング)

| 遠征プラン | 生成中（実際の検索と執筆を表示） |
|---|---|
| ![遠征プラン](docs/screenshots/briefing.png) | ![生成中](docs/screenshots/progress.png) |
| **大会ガイド（確認日と出典つき）** | **2大会の比較** |
| ![大会ガイド](docs/screenshots/race-guide.png) | ![比較](docs/screenshots/compare.png) |
| **準備の日程と時差調整** | **世界地図から大会を探す** |
| ![時差調整](docs/screenshots/race-jetlag.png) | ![世界地図](docs/screenshots/races-map.png) |

## 機能

- **遠征プラン** — 9項目（ビザ / フライト / 宿泊 / 食事 / 気候 / 機材輸送 / 通貨 / 注意事項 / 現地アプリ）。共有URL、PDF、カレンダー追加、競技別チェックリスト、「次にやること」
- **大会を探す** — 387大会を種目・地域・開催月で絞り込み、一覧と地図で表示。2大会を並べて比較
- **大会ガイド** — 開催日・エントリー・参加条件、渡航の基本（夏時間を反映した時差、入国条件、通貨、電源）、レース日から逆算した準備、時差調整プラン
- **危険情報** — 外務省の危険レベルを開催地ごとに確認。レベル2以上の開催地ではプランを作らせない

## 仕組み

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

| Layer | Tech |
|---|---|
| Frontend | Next.js 15 (App Router) / React 19 / TypeScript (strict) / Tailwind CSS |
| 生成 | Anthropic Claude Haiku 5.5 / Web Search / Prompt Caching |
| Backend | Next.js Route Handlers / NDJSON streaming / Upstash Redis |
| Map / Image | Leaflet / next/og |
| Quality | Vitest 単体テスト 633件 / Playwright E2E 166件（PC + スマホ）/ axe-core（WCAG 2.2 AA）/ GitHub Actions |
| Infra | Vercel / Vercel Analytics |

テストと CI は生成 API を呼ばないので、API キーなしで動き、費用もかからない。

## 開発の進め方

[Claude Code](https://claude.com/claude-code) を使って開発している。実装・テスト・ドキュメントの多くは AI と共同で書いたもので、該当するコミットには `Co-Authored-By` を残している。

自分が担ったのは、自分の遠征から出てきた課題の設定、何を作るかと優先順位、そして出来たものを使って確かめること。開発では次の条件を置いた。

- **実装したら毎回、実際のアプリで動作を確認してから終える** — テストが通るだけでは完了にしない
- **費用を抑える** — テストと CI では生成 API を呼ばず、結果は30日使い回す。1日と1か月の生成件数に上限を置く
- **利用者の画面に技術名を並べない** — 「AI」や API 名ではなく、遠征準備の言葉で書く

## 分かっている限界

- **生成した文章は誤りうる。** 12ケースの評価で正解と違う記述は0件だったが、12件だけであり、金額や所要時間は機械では採点できていない。出典リンクと「公式で要確認」で補っている。この評価は、渡航情報をモデルに渡すようにする前のもの
- **記録の厚さに差がある。** 参加費や受付まで確認できているのは一部の大会。`ironman.com` などは自動での閲覧を断っているため、人が確かめる必要がある（[一覧](docs/RACE_HAND_CHECKS.md)）。確認できていない項目は、画面にそう出す
- **変更の検知は手動。** 確かめ直す項目は `npm run races review` と `npm run travel review` で出せる
- 日本語のみ。時差調整は一般的な目安で、個人差は考慮していない

## ローカル起動

```bash
cp .env.example .env.local        # ANTHROPIC_API_KEY を設定（生成を試すときだけ必要）
npm install
npm run dev                       # http://localhost:3000
npm test                          # 単体テスト（ネットワーク・API 不要）

npx playwright install chromium   # 初回のみ
npm run build && npm run test:e2e # E2E + アクセシビリティ（API 不要）
```

## ドキュメント

| | |
|---|---|
| [設計と技術判断](docs/ENGINEERING.md) | キャッシュ、セキュリティ、ストリーミング、テスト、ディレクトリ構成 |
| [品質の評価](docs/EVALUATION.md) / [費用の上限](docs/COST_CONTROL.md) | 測り方と運用 |
| [大会データ](docs/RACE_DATA_SPEC.md) / [渡航データ](docs/TRAVEL_DATA_SPEC.md) | 出典・確認日・状態の持ち方 |
| [デザインシステム](DESIGN.md) / [変更履歴](CHANGELOG.md) | 画面のルールと判断の記録 |

## License

[MIT](./LICENSE)。生成された情報は参考情報です。ビザなどの重要事項は、必ず公式機関で確認してください。
