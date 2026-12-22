# Phase 7D-2 報告：大会の拡充、確認、更新の仕組み

2026-12-23。コミットとデプロイはしていない。有料の生成APIは使っていない。

## 1. 要約

- 開催中の大会は **271 → 383**（追加112）。目標の300を超えた。開催終了の2大会は数えていない。
- 第三者の情報に頼っていた56大会のうち、**HYROX 14大会を公式ページで確認**した。残る42大会（IRONMAN系39、HYROX 3）は未確認のまま。人が確かめるための一覧を作った（`docs/RACE_HAND_CHECKS.md`）。
- 国の渡航情報が無くても大会を載せられるようにした。9か国・地域の大会がこの形で載っている。
- 更新は、急ぐページから順に見る方式にした。300大会で月約13時間という試算（前提は9）。
- 500件と1,000件の架空データで、検索・地図・一覧に目立つ遅れは無かった。

## 2. 大会数

| 種目 | 前 | 後 |
|---|---|---|
| ロードマラソン | 79 | 128 |
| トレイル・ウルトラ（UTMB 60を含む） | 77 | 91 |
| IRONMAN 70.3 | 33 | 54 |
| IRONMAN Full | 41 | 42 |
| HYROX | 18 | 34 |
| Challenge Family | 23 | 23 |
| その他のトライアスロン | 0 | 11 |
| 合計 | 271 | 383 |

国・地域は59から69へ。変わったところ（前→後）：USA 48→68、Australia 17→22、France 13→20、Spain 13→20、Canada 11→16、UK 8→15、New Zealand 9→14、Austria 7→13、Italy 10→13、Germany 7→10、Switzerland 6→9、Thailand 5→8、South Africa 7→8、Brazil 5→7、Vietnam 6→7、Portugal 5→6、Poland 3→5、Mexico 3→5、Chile 4→5、Netherlands 3→4、Denmark 2→4、Norway 3→4、Greece 1→3、India 2→3、Morocco 0→3、Estonia 1→3、Colombia 0→2、Slovakia 1→2、Nepal 1→2、Belgium 0→2、Luxembourg 1→2、Turkey 1→2、Croatia 1→2、Cambodia 0→1、Réunion 0→1、Serbia 0→1、Sri Lanka 0→1、Malta 0→1、French Polynesia 0→1、Lithuania 0→1

## 3. 追加した大会

**その他のトライアスロン（11）** Altriman（レザングル）、Austria Triathlon Podersdorf（ポーダースドルフ）、CELTMAN! Extreme Scottish Triathlon（トリドン（スコットランド））、Triathlon International de Deauville（ドーヴィル）、Embrunman（アンブラン）、Escape From Alcatraz Triathlon（サンフランシスコ）、Himalayan XTRI（ポカラ）、Laguna Phuket Triathlon（プーケット）、Norseman Xtreme Triathlon（アイフィヨルド）、OstseeMan（グリュックスブルク）、Outlaw Triathlon（ノッティンガム）

**ロードマラソン（49）** Anchorage Mayor’s Marathon（アンカレジ）、Angkor Wat International Half Marathon（シェムリアップ）、Athens Marathon. The Authentic（アテネ）、Atlanta Marathon（アトランタ）、Auckland Marathon（オークランド）、Media Maratón de Bogotá（ボゴタ）、Termal Bologna Marathon（ボローニャ）、ČSOB Bratislava Marathon（ブラチスラバ）、Cairns Marathon Festival（ケアンズ）、Beneva Calgary Marathon（カルガリー）、California International Marathon（サクラメント）、Generali Köln Marathon（ケルン）、Nationwide Children’s Hospital Columbus Marathon（コロンバス（オハイオ州））、Eugene Marathon（ユージーン（オレゴン州））、Flying Pig Marathon（シンシナティ）、Graz Marathon（グラーツ）、Eximbank HCMC Marathon（ホーチミン）、Hobart Marathon Festival（ホバート）、Indianapolis Monumental Marathon（インディアナポリス）、Türkiye İş Bankası Istanbul Marathon（イスタンブール）、Khon Kaen International Marathon（コンケン）、Laguna Phuket Marathon（プーケット）、Oberbank Linz Donau Marathon（リンツ）、Loch Ness Marathon（インヴァネス）、Malta Marathon（スリーマ）、Manchester Marathon（マンチェスター）、International Marathon of Marrakech（マラケシュ）、Life Time Miami Marathon（マイアミ）、Moorea Marathon（モーレア島）、Napa Valley Marathon（ナパ）、Niagara Falls Marathon（ナイアガラフォールズ）、Tamarack Ottawa International Marathon（オタワ）、Philadelphia Marathon（フィラデルフィア）、Portland Marathon（ポートランド（オレゴン州））、Poznań Marathon（ポズナニ）、Queenstown Marathon（クイーンズタウン）、Royal Victoria Marathon（ビクトリア）、Run in Lyon（リヨン）、PUMA Salzburg Marathon（ザルツブルク）、Seattle Marathon（シアトル）、Zurich Maratón de Sevilla（セビリア）、Split Marathon（スプリト）、Sunshine Coast Marathon Festival（アレクサンドラヘッドランド）、Swedbank Tallinn Marathon（タリン）、Taupō Marathon（タウポ）、Medtronic Twin Cities Marathon（ミネアポリス・セントポール）、Vilnius Marathon（ヴィリニュス）、WACHAUmarathon（クレムス）、Wellington Marathon（ウェリントン）

**トレイル・ウルトラ（14）** Badwater 135（デスバレー（カリフォルニア州））、Gornergrat Zermatt Marathon（ツェルマット）、Grand Raid Réunion – Diagonale des Fous（サン＝ピエール）、Great Ocean Road Running Festival（ローン）、Leadville Trail 100 Run（レッドビル（コロラド州））、MDS Legendary – Marathon des Sables（ワルザザート（サハラ砂漠））、Motatapu（アロータウン）、Penyagolosa Trails（カステリョン）、Run Rabbit Run（スティームボート・スプリングス（コロラド州））、Six Foot Track Marathon（カトゥーンバ）、SwissPeaks Trail（ル・ブーヴレ）、TOR330 – Tor des Géants（クールマイユール）、Salomon Ultra Pirineu（バガ）、Vermont 100 Endurance Race（ウェストウィンザー（バーモント州））

**HYROX（16）** HYROX Amsterdam（アムステルダム）、HYROX Cancún（カンクン）、HYROX Chicago（シカゴ）、HYROX Cologne（ケルン）、HYROX Copenhagen（コペンハーゲン）、HYROX Glasgow（グラスゴー）、HYROX Lyon（リヨン）、HYROX Madrid（マドリード）、HYROX Málaga（マラガ）、HYROX Manchester（マンチェスター）、HYROX Mechelen（メヘレン）、HYROX Noida（グレーター・ノイダ）、HYROX Ottawa（オタワ）、HYROX São Paulo（サンパウロ）、HYROX Vienna（ウィーン）、HYROX Warsaw（ワルシャワ）

**IRONMAN 70.3（21）** IRONMAN 70.3 Agadir（アガディール）、IRONMAN 70.3 Aix-en-Provence（エクス・アン・プロヴァンス）、IRONMAN 70.3 Belgrade（ベオグラード）、IRONMAN 70.3 Bolton（ボルトン）、IRONMAN 70.3 Cartagena（カルタヘナ）、IRONMAN 70.3 Portugal-Cascais（カスカイス）、IRONMAN 70.3 Colombo（コロンボ）、IRONMAN 70.3 Cozumel（コスメル）、IRONMAN 70.3 Elsinore（ヘルシンガー）、IRONMAN 70.3 Emilia Romagna（チェルビア）、IRONMAN 70.3 Costa Navarino（コスタ・ナバリノ）、IRONMAN 70.3 Luxembourg（レーミッヒ）、IRONMAN 70.3 Málaga（マラガ）、IRONMAN 70.3 Nelson Mandela Bay（ケベハ（旧ポートエリザベス））、IRONMAN 70.3 Nice（ニース）、IRONMAN 70.3 Pucón（プコン）、IRONMAN 70.3 Rio de Janeiro（リオデジャネイロ）、IRONMAN 70.3 Switzerland（ラッパースヴィル＝ヨーナ）、IRONMAN 70.3 Tallinn（タリン）、IRONMAN 70.3 Valencia（バレンシア）、IRONMAN 70.3 World Championship（チャタヌーガ）

**IRONMAN Full（1）** IRONMAN Belgium（クノック＝ヘイスト）

## 4. 第三者の情報だけだった56大会

| 区分 | 数 | 結果 |
|---|---|---|
| HYROX | 17 | 14大会を、公式サポートサイトの開催地一覧で確認（日付は一致） |
| IRONMAN Full | 6 | 未確認。`ironman.com` が自動での閲覧を断っているため |
| IRONMAN 70.3 | 33 | 同上 |

HYROXの残る3大会：

- **Shanghai**（2027-02-26〜28）：公式の中国の一覧に無い。第三者サイトでも「チケット未発表」。開催が決まっていない可能性があり、最優先で確かめる。
- **Berlin**（2027-05-21〜30）：公式のドイツの一覧に無い。
- **World Championships**（香港、2027-06-10〜13）：公式の一覧では確認できなかった。

IRONMAN系は、北米の26大会の日付が、別の第三者（Slowtwitchに載った2027年の一覧）とも一致した。ただしどちらも公式ではないので「確認済み」にはしていない。**IRONMAN Canada-Ottawa** は、市の観光局が「日程は後日発表」としており、登録してある8月8日と合っていない。

今回足したIRONMAN系22大会と、公式サイトを読めなかった一般の大会も、第三者の情報として登録した。確かめる項目は全部で107大会の481項目。項目、いまの値、情報源、公式URLを `docs/RACE_HAND_CHECKS.md` に並べた。日程とエントリーに関わる大会が先に来る。

## 5. 主な項目の記録率

第三者の情報も含めた数。前は271大会、後は383大会。

| 項目 | 前 | 後 | 後のうち第三者 |
|---|---|---|---|
| 開催日（未発表と確認したものを含む） | 266（98%） | 372（97%） | 72 |
| エントリー状況 | 174（64%） | 250（65%） | 58 |
| 参加費 | 18（7%） | 51（13%） | 2 |
| 制限時間 | 86（32%） | 126（33%） | 4 |
| コース | 98（36%） | 127（33%） | 62 |
| 最寄り空港 | 63（23%） | 83（22%） | 83 |

このほか、気温124大会、水温117大会、獲得標高73大会、出場資格32大会、健康診断書29大会、必携装備16大会。

**ウェットスーツの可否、バイクの預託、公式ホテル、エイド、レンタルはほとんど記録していない。** 参加費も13%にとどまる。大会ごとに別のページを読む必要があり、数を増やすことを優先した。

## 6. 既存の大会の修正

- HYROX 14大会を第三者の情報から確認済みへ
- 既存と新規の31大会に、参加費・受付状況・制限時間を39項目追加。値は保存した公式ページの本文と照合した
- Midnight Sun、Penang Bridge、Veniceの制限時間は、2027年の内容だと確かめられず、足していない

## 7. 国の渡航情報との分離

- 国の情報が無い国：ベルギー、セルビア、スリランカ、マルタ、コロンビア、リトアニア、カンボジア、フランス領ポリネシア、レユニオン
- 大会ページには「この国の渡航情報は、まだ確認していません」と出し、不要という意味ではないと添えて、外務省の海外安全ホームページへ案内する。時差と距離は開催地の座標から計算して出す
- 結果ページの「入国・渡航認証」も、国の情報が無いときは外務省へ案内する
- 遠征プランはこれまでどおり作れる。**有料の生成は使っていないため、国情報が無い国での実際の出力は確かめていない**
- 危険度は国の中でも場所で違うことを画面に書いた

**安全上の扱いの提案**（既存の方針は変えていない。レベル2以上の地域の大会は今も載せていない）

| 外務省の危険レベル（開催地の区域） | 掲載 | 注意喚起 | プラン生成 |
|---|---|---|---|
| なし・1 | する | 出典と確認日を添える | する |
| 2（不要不急の渡航は止める） | 判断が必要 | 目立つ警告を先頭に | 警告つきで可とするか、判断が必要 |
| 3以上 | しない | — | しない |

危険情報は国とは別に「区域ごと」に持つのがよい。コロンビアやカンボジアのように、開催地はレベル1でも同じ国の別の場所がレベル2〜3のことがあるため。

## 8. 更新のやり方

| コマンド | 内容 |
|---|---|
| `npm run races review [件数]` | 先に見るページを、急ぐ順に。1ページで複数の大会を確かめられるものはまとめる |
| `npm run races review all` | 確かめる項目のすべて |
| `npm run races manual <file.md>` | 人が公式で確かめる項目の表 |
| `npm run races seen …` | 変わっていなかったので確認日だけ更新。公式で確かめたら「確認済み」に |
| `npm run races workload` | 作業量の試算 |

急ぐ順は、開催が近い、受付の開始日や締切を過ぎた、食い違いがある、よく見られる大会、で決める。`seen` も取込と同じで、先に変更を見せ、`undo` で戻せる。どのコマンドも外部サイトへはアクセスしない。定期実行も動かしていない。

**30日ごとに全大会のエントリーを見直すのは現実的でない。** そこで見直しの間隔を変えた。

| 状態 | エントリーの見直し |
|---|---|
| 開催まで180日以内 | 30日 |
| それより先 | 90日 |
| 受付終了・売り切れ | 120日 |
| 開始日が分かっている | 90日。開始日が来たらすぐ |

日程も、180日より先なら90日から180日へ延ばした。画面で「要再確認」に変わる日数（30日・90日）は変えていない。そのため、先の大会は見直しの前に「要再確認」と出ることがある。

## 9. 作業量の試算（月平均）

| 大会数 | いまの間隔 | 全大会を30日・90日ごと |
|---|---|---|
| 300 | 157ページと翌年分25大会、約13時間 | 252ページ、約18時間 |
| 500 | 261ページと翌年分42大会、約21時間 | 420ページ、約29時間 |
| 1,000 | 496ページと翌年分83大会、約41時間 | 805ページ、約57時間 |

前提は、見直しが1ページ3分、翌年の入力が1大会12分。**この分数は仮定で、計っていない。** いま記録してある項目だけの作業量で、空いている項目を埋める時間は入っていない。

1人で続けるなら500大会前後が目安。1,000大会にするなら、主催団体からのデータ提供か、人手を増やすことが前提になる。

## 10. 検索と表示

架空の大会はテスト用のコピーにだけ入れた。本番ビルドを同じPCで動かし、3回の中央値を取った。スマホはCPUを4分の1に落とした条件で、実機ではない。通信の遅さは入っていない。

| | 383件 | 500件 | 1,000件 |
|---|---|---|---|
| PC：検索 | 81ms | 51ms | 55ms |
| PC：地図を開く | 433ms | 438ms | 450ms |
| スマホ：検索 | 197ms | 258ms | 154ms |
| スマホ：並び替え | 157ms | 165ms | 131ms |
| スマホ：次の60件 | 1,067ms | 1,235ms | 901ms |
| スマホ：地図を開く | 897ms | 1,139ms | 1,074ms |
| スマホ：地図で検索 | 512ms | 468ms | 794ms |
| JavaScriptの転送量 | 210KB | 215KB | 231KB |

件数による差は測定のばらつきと同じくらいで、一覧の作りは変えなかった。架空データは文章が似ていて圧縮されやすいので、実データ1,000件の転送量はこれより増える。1,000件のビルドも約1分で終わった。

「日本から近い順」は、比較のたびに飛行時間を計算していたのを、1大会1回にした。画面側は計算結果を使い回すので、利用者への影響は無かった。1,000件での「近い順」の速さは計っていない。

## 11. テスト

| 検査 | 結果 |
|---|---|
| 型検査、lint、本番ビルド | 問題なし |
| 単体テスト | 539件すべて成功 |
| E2E | 140件中139件成功、1件はスマホ対象外のため省略 |
| 大会データの検査 | 誤り0、人が確かめる点3（どれも別の大会） |
| 全大会ページ | 385ページすべて開き、必要な欄が出る（終了2大会を除く） |

## 12. 残っている課題

- IRONMAN系39大会と、今回足した22大会の公式確認。人がブラウザで見る必要がある
- HYROX Shanghaiが本当に開催されるか
- 124大会のエントリー状況、多くの大会の参加費が空いている
- 翌年の情報がまだ無い9大会
- 出典の無い古い基本情報が6件
- 遅い端末や回線では、`/races` を開いた直後（準備が終わる前）に検索欄へ入れた文字が消える。大会数とは関係なく起きる。今回は直していない
- 公式サイトが読めない、または2027年の日付が確かめられず見送った大会：Melbourne、Lausanne、Adelaide、Munich、Ultra-Trail Cape Town、Patagonmanなど

## 13. Phase 7F.1への引き継ぎ

1. 国の情報が無い9か国・地域を埋める。`npm run races review all` の「国の渡航情報が無い」に出る
2. 国の情報にも、項目ごとの出典・確認日・状態を持たせる。今は国全体で「2026年12月時点」だけ
3. 危険情報を区域ごとに持つ。7の表のレベル2の扱いを決める
4. フランス領ポリネシアとレユニオンのような、本国と入国条件が違う地域の扱い
5. 大会データ側は、国名と時刻帯があれば国の情報に依存しない。国データの作り直しで大会データを直す必要は無い
