# 大会データの仕様

大会を足す人、直す人のための文書。型の正本は [`lib/race-data/schema.ts`](../lib/race-data/schema.ts)、検査の正本は [`race-tools/`](../race-tools) にある。この文書と食い違ったら、コードが正しい。

## 1. 全体像

```
data/races/<id>.json   1大会1ファイル。人が直すのはここだけ
      │  npm run races build（取込のときは自動）
      ├─→ data/race-index.json    一覧・検索・地図・フォームが読む（出典や開催年は入らない）
      └─→ data/race-photos.json   写真
```

- 一覧に必要な項目だけを `race-index.json` に抜き出し、ブラウザにはそれだけを送る。出典・開催年・参加条件はサーバー側に残る。
- `race-index.json` と `race-photos.json` は手で直さない。元のファイルとずれるとテストが失敗する。

### 3つの層

| 層 | 置き場所 | 例 | 変わる頻度 |
|---|---|---|---|
| 大会そのもの | ファイルの直下 | 名前、開催地、公式サイト、種目と距離、例年の月 | ほとんど変わらない |
| 開催年 | `editions[]` | 開催日、エントリー状況、参加費、その年だけの会場、中止・延期 | 毎年 |
| 選手が準備する条件 | 毎年同じなら `facts`、年ごとに変わるなら `editions[].facts` | コースの特徴／出場資格、健康診断書、制限時間 | 項目による（第4節） |

## 2. 項目

### 大会（必須は ●）

| 項目 | | 内容 |
|---|---|---|
| `id` | ● | 半角小文字・数字・ハイフン。ファイル名でありURL（`/races/<id>`）でもある。**一度公開したら、大会名が変わっても変えない** |
| `name` / `nameJa` | ● | 正式名称（スポンサー名が年ごとに変わるものは除く）／日本語名 |
| `discipline` | ● | 競技（第3節） |
| `website` | ● | 大会の公式ページ。`https` のみ |
| `place` | ● | `country`（`lib/countries.ts` の英語名）、`city`、`cityJa`、`coords`（`[経度, 緯度]`。街の位置でよい） |
| `place.timeZone` | | 国の中に時差がある国では必須。検査が経度とのずれを見つける |
| `month` | ● | 例年の開催月。日付は開催年の側に書く |
| `basics` | ● | 名前・開催地・例年の月・公式サイトを、いつどのページで確かめたか |
| `events` | ● | 種目。1件以上。**先頭がその大会を代表する**（一覧の距離と種目になる） |
| `editions` | ● | 開催年。古い順。まだ無ければ `[]` |
| `aliases` / `formerNames` | | 略称・別表記／以前の正式名称。検索と、入力された大会名の照合に使う |
| `series` / `organizer` / `officialHosts` | | シリーズ／主催者／主催者が使う別サイト（エントリー用など） |
| `heldWith` | | 同じ週末に開く、**別のページを持つ**大会のid。重複の警告を止める。両側に書く |
| `facts` | | 毎年同じ条件 |
| `description` / `tagline` / `badge` / `photo` / `order` | | 表示用。`badge` は `lib/race-filter.ts` の `BADGE_LABELS` にあるものだけ。`order` は既存の並びを保つためのもので、新しい大会には付けない（名前順で後ろに並ぶ） |
| `ended` | | 開催を終えた大会。`note`・`source`・`checkedOn`、あれば後継の `successor`。ファイルは消さない |

### 種目 `events[]`

`id`・`name`・`format` が必須。`distanceKm`、`climbM`、`distanceText`（「約87–90km」のように数字1つで書けないとき）、`divisions`（Open・Pro・Doubles など）、`check`（距離を確かめたページ）は任意。

**同じ大会の別距離か、別の大会か。** 公式ページとエントリーが1つなら1大会の `events`。公式ページとエントリーが別なら別の大会にして `heldWith` でつなぐ（例：同じ週末のIRONMANと70.3）。

### 開催年 `editions[]`

| 項目 | 内容 |
|---|---|
| `year`（必須） | 始まる日の年 |
| `name` / `number` | その年の正式名称（スポンサー名など）／第何回 |
| `dates` | `start`、複数日なら `end`、種目ごとの日は `byEvent` |
| `place` | **その年だけ**いつもの開催地と違うとき、または会場が分かるとき（`city`・`venue`） |
| `registration` | `state`（`not_yet`・`open`・`closed`・`sold_out`）、種目ごとに違えば `byEvent`、`methods`（`general`・`lottery`・`qualification`・`invitation`）、`opensOn`、`closesOn` |
| `fee` | `[{ amount, currency, event? }]` |
| `pages` | `race`・`entry`・`guide` のリンク。**リンクがあることは、内容を確認したことを意味しない** |
| `facts` | その年の参加条件（第4節） |
| `disruption` | `cancelled` か `postponed` と、その出典 |

「開催済み」は書かない。日付から分かるので、開催後に直す作業は要らない。

## 3. 分類の定義

4つの別々のものとして持つ。混ぜない。

| 分類 | 項目 | 値 |
|---|---|---|
| 競技 | `discipline` | `road-running`・`trail-running`・`triathlon`・`hyrox` |
| 種目の形式（距離） | `events[].format` | `triathlon-full`・`-half`・`-olympic`・`-other`、`marathon`、`half-marathon`、`road-ultra`、`road-other`、`trail-ultra`、`trail-short`、`hyrox` |
| シリーズ | `series` | `ironman`・`ironman-70.3`・`challenge`・`wmm`・`utmb`・`hyrox` |
| 参加区分 | `events[].divisions` | 自由記述 |

- 70.3 は**シリーズ**で、距離としては `triathlon-half`。Challenge Family のハーフも同じ形式になる。
- 画面の絞り込み（トライアスロン・マラソン・HYROX・ウルトラ）は、代表種目の `format` から決まる。手では書かない。
- 形式ごとに距離の範囲があり、外れるとエラーになる（`marathon` で113km など）。
- 競技やシリーズを増やすときは `schema.ts` の表に1行足す。シリーズには公式サイトのホスト名を必ず書く。

## 4. 参加条件の項目

| 項目 | 置き場所 | 対象 | 出場可否に関わる |
|---|---|---|---|
| `course` コースの特徴、`climate` 開催時期の気温、`airports` 最寄り空港 | 大会 | 全競技 | |
| `waterTemp` 水温 | 大会 | トライアスロン | |
| `qualification` 出場資格、`documents` 必要書類 | 開催年 | 全競技 | ● |
| `medical` 健康診断書 | 開催年 | HYROX以外 | ● |
| `licence` 競技ライセンス | 開催年 | トライアスロン | ● |
| `kit` 必携装備 | 開催年 | トレイル | ● |
| `cutoff` 制限時間、`checkIn` 選手受付、`aid` エイド・補給 | 開催年 | 全競技 | |
| `wetsuit`・`equipment` 機材の規定 | 開催年 | トライアスロン | |

値は日本語の文のリスト。一部の人だけに当たる条件は `for` で絞る。

```json
"medical": {
  "status": "confirmed",
  "value": [
    { "text": "健康診断書が必要", "for": { "events": ["110k"] } },
    { "text": "会員証でもよい", "for": { "nationalities": ["イタリア"] } }
  ],
  "source": "https://…/rules",
  "checkedOn": "2026-12-18"
}
```

`for` に使えるのは `events`・`nationalities`・`category`（年代別など）・`entry`（一般・抽選・旅行会社など）。

## 5. どこまで確かか

開催日・エントリー・参加条件などは、値だけでなく「どこまで確かか」を一緒に持つ。

| 状態 | `status` | 必要なもの | 意味 |
|---|---|---|---|
| 公式情報で確認済み | `confirmed` | 値・`source`・`checkedOn` | 主催者か公的機関のページで**読んだ** |
| 第三者情報のみ | `reported` | 値・`source`・`checkedOn` | 報道や掲載サイトにだけある |
| 該当する要件が存在しない | `none` | `source`・`checkedOn` | 公式で「無い」「未発表」と確かめた |
| 出典の記録が無い | `unverified` | 値 | 値はあるが、誰がどこで見たか分からない |
| 情報源間で矛盾 | `conflict` | `claims`（2件以上） | 同じ重さの情報源が違うことを言っている |
| 未確認 | **項目ごと書かない** | ― | 誰も調べていない |
| 情報が古くなっている | 書かない | ― | `checkedOn` から計算する（第8節） |

- **「未確認」と「該当なし」は違う。** 調べていないなら書かない。`none` は公式で確かめたときだけ。
- 公式かどうかは自己申告にしない。`source` のホスト名が `website`・`officialHosts`・シリーズのホストのどれかなら公式、`go.jp` などは公的機関、それ以外は第三者と、コードが決める。報道を `confirmed` にすると検査がエラーにする。
- 推測で埋めない。前年の日付から翌年を計算しない。前年の条件を翌年へ写さない。

### 情報源の選び方

1. 大会の公式サイト、公式のエントリーページ、競技規則・参加者ガイド
2. シリーズの公式サイト、公的機関（入国・気象など）
3. 上の2つに無いときだけ、報道や掲載サイト（`reported`）

検索結果の要約や、他の大会一覧サイトを写したものは使わない。文章と写真は写さず、事実だけを自分の言葉で書く。

### 自動アクセスについて

各サイトの `robots.txt` を2026-12-18と21に確認した。

| サイト | 状態 | 使い方 |
|---|---|---|
| `ironman.com` | Claudeなどの自動取得を断っている | **人がブラウザで読む** |
| `hyrox.com`、`comrades.com` | 同上 | 同上 |
| `goldcoastmarathon.com.au`、`nyrr.org` | 自動アクセスに403や待合室を返す | 同上 |
| その他 | 断っていない | 読んでよい。1サイト毎秒1回まで |

断られたら別の方法で取りに行かない。断られたことは、大会が終わったことを意味しない。

## 6. コマンド

```
npm run races check                  誤りと、人が見たほうがよい点を探す
npm run races review [all]           次に確認する情報の一覧
npm run races show <id>              1大会の内容を、信頼度つきで表示
npm run races import <file>          取り込むとどう変わるかを見る（書き込まない）
npm run races import <file> ok       取り込む
      replace=<項目,…>   いまの値より取込ファイルを優先する項目
      distinct=<id,…>    似た大会があっても、別の大会として足すid
npm run races undo                   最後の取込を元に戻す
npm run races links                  リンク確認の対象を数える（アクセスしない）
npm run races links run [id …]       リンクを実際に確認する
npm run races build                  data/races を手で直した後に、一覧ファイルを作り直す
```

有料のAPIはどれも使わない。ネットワークに出るのは `links run` だけ。

## 7. 大会を足す・直す

### 1件だけ直す

`data/races/<id>.json` を直し、`npm run races build`。誤りがあれば何も書かずに止まる。

### まとめて足す・更新する

1. CSVかJSONを作る。見本は [`race-tools/examples/`](../race-tools/examples)（架空の大会。住所が `.example` なので、そのままでは取り込めない）。
2. `npm run races import <file>` で差分を見る。**この時点では何も書き込まれない。**
3. 誤りを直す。「見送り」は、いまの値と食い違ったので従わなかった項目。取込側が正しいと確かめた項目だけ `replace=` に書く。
4. `ok` を付けて書き込む。
5. `npm run races check`、`npm run races show <id>`、`npm test`。
6. 間違えたら `npm run races undo`。長い履歴は git に残る。

同じファイルをもう一度取り込んでも、何も変わらない。

### 新しい大会に最低限必要なもの

`id`・`name`・`nameJa`・`discipline`・`website`・`country`・`city`・`cityJa`・`lon`・`lat`・`month`・`format`。出典と確認日が無いと `unverified` になり、`review` に載り続ける。

### CSVの書き方

**1行＝ある日に読んだ1つのページ。** 行にあるものは、すべて `source` のページで `checkedOn` に読んだものとして扱う。ページが2つなら2行に分ける。

```csv
id,name,nameJa,discipline,website,country,city,cityJa,lon,lat,month,format,year,start,registration,methods,medical,source,checkedOn
example-half-langkawi,Example 70.3 Langkawi,架空の70.3 ランカウイ,triathlon,https://half-langkawi.example/,Malaysia,Langkawi,ランカウイ,99.8,6.35,11,triathlon-half,2027,2027-11-20,open,general,なし,https://half-langkawi.example/2027,2026-12-18
```

- 空欄は「この行では分からない」。`なし`・`未発表` は「公式で無いと確かめた」。
- リストは `|` で区切る（`qualification|lottery`）。`lon`・`lat` は両方そろえる。
- 使える列は `race-tools/csv.ts` の `COLUMNS`。知らない列はエラーになる。
- 一部の人だけの条件、種目ごとの開催日、出典の違う値の組み合わせは、JSONで書く（形は `data/races/*.json` と同じ。変えたい項目だけでよい）。

### 取込の決まり

| いまの値 | 取り込む値 | 結果 |
|---|---|---|
| 無い | ある | 足す |
| ある | 同じで、確認日が新しい | 確認日を更新 |
| 確認済み | 同じサイトを**後の日に**読んだ、違う値 | 置き換える（サイトが変わった） |
| 確認済み | 別の公式・公的サイトの、違う値 | 両方を残して `conflict` |
| 確認済み | 第三者・出典なし・古い確認日 | **従わない**（見送り） |
| 出典なし・第三者 | 確認済み | 置き換える |
| `conflict` | 何でも | 従わない。人が決めて `replace=` |
| 名前・開催地・距離など | 違う値 | 従わない。`replace=` で指定した項目だけ直す |

- 取込が項目や大会を消すことは無い。
- 名前や開催地が食い違っている間は、`basics` も確認済みにしない。
- 誤りが1件でもあれば、1件も書き込まない。

## 8. 古くなった情報

| 項目 | 確認し直すまで |
|---|---|
| エントリー状況、参加費 | 30日 |
| 開催日、開催地 | 90日 |
| 参加条件 | 180日 |
| 名前・公式サイトなど | 365日 |

`npm run races review` が、急ぐ順に並べて公式ページのURLと一緒に出す。受付開始日や締切を過ぎたときは、30日を待たずに載る。データは変えない。確認した人が取込で更新する。

リンクは `npm run races links run` で確かめる。リンク切れ（404・410）、恒久的な転送、つながらない、自動アクセスを断られた、を区別する。**403や429は「リンク切れ」に数えない。** 内容は読まず、`robots.txt` に従い、1サイト毎秒1回まで。定期実行はしていない。

## 9. 次の年に切り替える

1. 大会が終わると、その開催年は自動で「開催済み」になり、`review` に「次の開催年の情報が無い」と出る。
2. 公式で翌年の日付を確かめて取り込む（`year` が新しい行）。**まだ発表されていなければ `start` に `未発表`。**
3. 前の年は残す。条件は写さず、翌年のページで読み直す。

中止は `disruption` に書くと、その年を飛ばして次の年を使う。延期は新しい日程が出るまで `review` に載る。名前が変わったら `name` を直して古い名前を `formerNames` へ。`id` はそのまま。

## 10. 検査で見つかるもの

**エラー**（あると取り込めず、テストも失敗する）

- 必須項目が無い、知らない項目、型の違い、IDの形、ファイル名との不一致
- 同じ名前の大会、存在しない大会・種目への参照
- `https` でないURL、架空のアドレス、実在しない日付、開催年と日付の不一致、終わりが始まりより前
- 座標が国の外、時刻帯と経度のずれ、地域や国旗の無い国
- 競技・形式・距離・シリーズの不一致、その競技に無い参加条件
- 出典か確認日が無い `confirmed`、第三者の出典なのに `confirmed`、未来の確認日
- 受付の日付と状態の不一致、開催後・中止なのに受付中、終了した大会の先の開催日

**人が確かめる点**（正しいこともある）

- 重複かもしれない大会（同じ公式ページ、または同じ種目・40km以内・前後1か月）。**取込のときはエラーになり、`distinct=` で別の大会だと示す**
- 例年の月から離れた開催日、2週間を超える開催、開催日より後の締切、距離の無い種目

古くなっただけのものはここには出ない。日付が進んだだけでテストが失敗しないように、`review` に分けてある。

## 11. 国を足すとき

新しい国の大会は、次がそろわないとエラーか警告になる。

1. `data/country-iso.json`（国旗。`npm run flags`）
2. `lib/race-filter.ts` の `REGION_COUNTRIES`（地域）
3. `race-tools/country-boxes.ts`（座標の範囲）
4. `lib/countries.ts`（通貨・電源など。プランが使う）

## 12. プラン生成との関係

`findRaceContext(大会名)`（[`lib/race-data/context.ts`](../lib/race-data/context.ts)）が、大会の情報を信頼度つきで返す。**まだプラン生成からは呼んでいない。** 使うときの約束は次のとおり。

| `trust` | 使い方 |
|---|---|
| `confirmed` | 確認日を添えて書いてよい |
| `none` | 「不要」「未発表」と書いてよい |
| `verify` | `reason`（古い・第三者など）がある。検索で確かめ直す |
| `conflict` | `claims` を両方示す。どちらかを選ばない |
| `unknown` | 「確認できていない」と書く。不要とは書かない |
