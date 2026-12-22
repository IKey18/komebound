# Phase 7D-1 報告：大会データの拡充と実用情報

2026-12-23。大会データ、大会ページ、参加条件の表示が対象。モデル、プロンプト、費用の制限、本番環境は変えていない。有料のプラン生成は使っていない。コミットもデプロイもしていない。

## 結論

- 開催中の大会は **54 → 271**（追加217）。目標の150を超えた。開催終了の2大会は数えていない。
- **56大会（70.3の33、HYROXの17、IRONMAN Fullの6）は、公式サイトを直接読んでいない。** `ironman.com` と `hyrox.com` が自動での閲覧を断っているため。日程などは第三者の一覧から取り、画面では「公式ではなく第三者の情報」「要再確認」と出る。人がブラウザで公式を見れば「確認済み」に上げられる。
- 大会ページに、開催日・エントリー・参加費・コース・気温・空港が、AIを使わず直接出るようになった。以前は「5月開催」としか出ていなかった。

## 1. 件数

| | 前 | 後 |
|---|---|---|
| 開催中 | 54 | **271** |
| 開催終了（ページだけ残す） | 2 | 2 |
| 国・地域 | 26 | 59 |

## 2. 種目別

| 種目 | 前 | 後 | 目安 |
|---|---|---|---|
| ロードマラソン | 14 | 79 | 40以上 |
| IRONMAN Full | 35 | 41 | 確認できる全大会 |
| IRONMAN 70.3 | 0 | 33 | 30以上 |
| UTMB・トレイル・ウルトラ | 4 | 77 | 15以上 |
| HYROX | 1 | 18 | 15以上 |
| Challenge Family | 0 | 23 | 10以上 |

トレイル・ウルトラの内訳は、UTMB World Series 60、その他のトレイル14、ロードのウルトラ3。

IRONMAN Fullで未収録と分かっているのは、Belgium（国の情報が未整備）とOman（12の理由）。

## 3. 国・地域別（前→後）

USA 13→48、Australia 5→17、Spain 4→13、France 4→13、Canada 0→11、Italy 2→10、New Zealand 1→9、UK 2→8、Germany 3→7、South Africa 2→7、South Korea 1→7、Austria 1→7、Taiwan 1→7、Malaysia 1→6、China 0→6、Vietnam 1→6、Switzerland 1→6、Thailand 0→5、Brazil 1→5、Portugal 1→5、Hong Kong 1→4、Philippines 1→4、Chile 0→4、Netherlands 1→3、Indonesia 0→3、Argentina 0→3、Poland 0→3、Mexico 1→3、Sweden 1→3、Norway 0→3、Denmark 1→2、Latvia 0→2、Mongolia 0→2、India 0→2、Singapore 2→2、Slovenia 0→2、Antarctica 0→1、Bhutan 0→1、Romania 0→1、Hungary 0→1、Slovakia 0→1、Uzbekistan 0→1、Finland 0→1、Ireland 0→1、Nepal 0→1、Japan 1→1、Estonia 1→1、Croatia 0→1、Turkey 0→1、Tanzania 0→1、Luxembourg 0→1、Macau 0→1、Greenland 0→1、Czech Republic 0→1、Ecuador 0→1、Iceland 0→1、Greece 0→1、Andorra 0→1、Zimbabwe 0→1

## 4. 追加した大会

**ロードマラソン（65）**

Amazing Thailand Marathon Bangkok（バンコク）、Antarctic Ice Marathon（ユニオン氷河）、Australian Outback Marathon（ユララ（ウルル））、Maybank Marathon Bali（バリ島・ギャニャール）、Barcelona Marathon（バルセロナ）、Bhutan International Marathon（プナカ）、Big Five Marathon（エンタベニ（リンポポ州））、Big Sur International Marathon（ビッグサー（カリフォルニア州））、Borneo International Marathon（コタキナバル）、Borobudur Marathon（マゲラン（中部ジャワ州））、Budapest Marathon（ブダペスト）、Maratón Internacional de Buenos Aires（ブエノスアイレス）、Buriram Marathon（ブリーラム）、Canberra Marathon（キャンベラ）、Sanlam Cape Town Marathon（ケープタウン）、Muang Thai Chiang Mai Marathon（チェンマイ）、Christchurch Marathon（クライストチャーチ）、Copenhagen Marathon（コペンハーゲン）、Danang International Marathon（ダナン）、Irish Life Dublin Marathon（ダブリン）、Edinburgh Marathon（エディンバラ）、Firenze Marathon（フィレンツェ）、Frankfurt Marathon（フランクフルト）、Grandma’s Marathon（ダルース（ミネソタ州））、Great Wall Marathon（黄崖関（天津市））、Gyeongju International Marathon（慶州（キョンジュ））、Ha Long Bay Heritage Marathon（ハロン）、Chevron Houston Marathon（ヒューストン（テキサス州））、JTBC Seoul Marathon（ソウル）、Jungfrau-Marathon（インターラーケン）、The Kauai Marathon（カウアイ島・ポイプ（ハワイ州））、Kilimanjaro Marathon（モシ）、EDP Lisbon Marathon（リスボン）、NLB Ljubljana Marathon（リュブリャナ）、Los Angeles Marathon（ロサンゼルス）、ING Night Marathon Luxembourg（ルクセンブルク）、Macao International Marathon（マカオ）、Marathon du Médoc（ポイヤック）、Marine Corps Marathon（アーリントン（ワシントンD.C.近郊））、Midnight Sun Marathon（トロムソ）、Milano Marathon（ミラノ）、New Taipei City Wan Jin Shi Marathon（新北市・万里）、Oslo Marathon（オスロ）、Patagonian International Marathon（トーレス・デル・パイネ）、Penang Bridge International Marathon（ペナン）、Polar Circle Marathon（カンゲルルススアーク）、Polar Night Marathon（トロムソ）、EDP Porto Marathon（ポルト）、Prague Marathon（プラハ）、Reykjavik Marathon（レイキャビク）、Rimi Riga Marathon（リガ）、Maratona do Rio（リオデジャネイロ）、Run Rome The Marathon（ローマ）、Rotorua Marathon（ロトルア）、NN Marathon Rotterdam（ロッテルダム）、San Francisco Marathon（サンフランシスコ）、Maratón de Santiago（サンティアゴ）、Stockholm Marathon（ストックホルム）、Tata Mumbai Marathon（ムンバイ）、TCS Toronto Waterfront Marathon（トロント）、BMO Vancouver Marathon（バンクーバー）、Venice Marathon（ヴェネツィア）、Victoria Falls Marathon（ビクトリアフォールズ）、Vienna City Marathon（ウィーン）、Warsaw Marathon（ワルシャワ）

**UTMB World Series（58）**

Arc of Attrition by UTMB（ペランポース）、Boréalys Mont-Tremblant by UTMB（モン・トランブラン（ケベック州））、Bucovina Ultra Rocks by UTMB（クンプルング・モルドヴェネスク）、Canyons Endurance Runs by UTMB（オーバーン（カリフォルニア州））、Chiang Mai Thailand by UTMB（チェンマイ）、Chianti Ultra Trail by UTMB（ラッダ・イン・キャンティ）、Chihuahua by UTMB（チワワ州・コッパーキャニオン）、Desert RATS Trail Running Festival by UTMB（フルータ（コロラド州））、Eiger Ultra Trail by UTMB（グリンデルワルト）、Gauja Trail by UTMB（ツェーシス）、Grand Raid Ventoux by UTMB（マロセーヌ）、Grindstone Trail Running Festival by UTMB（マウント・ソロン（バージニア州））、Istria 100 by UTMB（ウマグ）、Jujuy Fuerza Sagrada by UTMB（プルママルカ）、Julian Alps Trail Run by UTMB（クランスカ・ゴーラ）、Kaçkar by UTMB（アイデル（リゼ県））、KAT100 by UTMB（フィーバーブルン）、Kodiak Ultra Marathons by UTMB（ビッグベアレイク（カリフォルニア州））、Kullamannen by UTMB（モレ）、Trail of the Kings - Lake Toba by UTMB（サモシール島（北スマトラ州））、Malaysia Ultra-Trail by UTMB（タイピン（ペラ州））、Monte Rosa Walserwaeg by UTMB（グレッソネイ・サン・ジャン）、Mountain Ultra Trail by UTMB（ジョージ）、mozart 100 by UTMB（フシュル・アム・ゼー）、Oh Meu Deus by UTMB（セイア）、Paraty Brazil by UTMB（パラチー）、Patagonia Bariloche by UTMB（サン・カルロス・デ・バリローチェ）、Paznaun Ischgl Ultra Trail by UTMB（イシュグル）、Pieniny by UTMB（シュチャブニツァ）、Puerto Vallarta by UTMB（プエルト・バジャルタ）、Quito Trail Ecuador by UTMB（キト）、Restonica Trail by UTMB（コルテ（コルシカ島））、Rothrock by UTMB（ステートカレッジ（ペンシルベニア州））、Skyline Scotland by UTMB（フォート・ウィリアム）、Snowbasin by UTMB（ハンツビル（ユタ州））、Speedgoat Mountain Races by UTMB（スノーバード（ユタ州））、Stubai Ultra Trail by UTMB（ノイシュティフト・イム・シュトゥーバイタール）、Tarawera Ultra-Trail by UTMB（ロトルア）、Tenerife Bluetrail by UTMB（プエルト・デ・ラ・クルス（テネリフェ島））、Torrencial Chile by UTMB（バルディビア）、Trail 100 Andorra by UTMB（オルディノ）、Trail Alsace by UTMB（オベルネ）、Trail du Saint Jacques by UTMB（ル・ピュイ・アン・ヴレ）、Trail Verbier St Bernard by UTMB（ヴェルビエ）、TransJeju by UTMB（西帰浦（済州島））、TransLantau by UTMB（ランタオ島）、Ultra-Trail Australia by UTMB（カトゥーンバ（ニューサウスウェールズ州））、Ultra Trail Chattanooga by UTMB（チャタヌーガ（テネシー州））、Ultra-Trail Kosciuszko by UTMB（スレドボ（ニューサウスウェールズ州））、Ultra-Trail Mogan by UTMB（徳清（浙江省））、Baie du Mont-Saint-Michel by UTMB（モン・サン・ミシェル）、Eryri by UTMB（ランベリス）、Ultra Trail Whistler by UTMB（ウィスラー（ブリティッシュコロンビア州））、Val d'Aran by UTMB（ビエラ）、Vietnam Highlands Trail by UTMB（ダラット）、Wildstrubel by UTMB（クラン・モンタナ）、Xtrail by UTMB（屏東県・墾丁）、Zugspitz Ultra Trail by UTMB（ガルミッシュ・パルテンキルヒェン）

**Challenge Family（23）**

Challenge Almere-Amsterdam（アルメレ）、Challenge Barcelona（バルセロナ）、Challenge Cesenatico（チェゼナーティコ）、The Championship（シャモリーン）、Challenge Florianópolis（フロリアノポリス）、Challenge Fortaleza（フォルタレザ）、Challenge Forte Village（サルデーニャ島）、Challenge Gdańsk（グダニスク）、Challenge Gunsan-Saemangeum（群山（クンサン））、Challenge Kaiserwinkl-Walchsee（ヴァルヒゼー）、Challenge Mogán-Gran Canaria（モガン（グラン・カナリア島））、Challenge Montréal（モントリオール）、Challenge Peguera-Mallorca（ペゲラ（マヨルカ島））、Challenge Québec（ケベック・シティ）、Challenge Roth（ロート）、Challenge Salou-Costa Daurada（サロウ）、Challenge Samarkand（サマルカンド）、Challenge Shanghai（上海）、Challenge Taiwan（台東）、Challenge Turku（トゥルク）、Challenge Vieux Boucau（ヴュー・ブコー・レ・バン）、Challenge Wānaka（ワナカ）、Challenge Xiamen（厦門（アモイ））

**その他のトレイル（13）**

Tenzing Hillary Everest Marathon（ナムチェ・バザール）、Gobi March（カラコルム）、Hardrock Hundred Endurance Run（シルバートン（コロラド州））、Javelina Jundred（ファウンテンヒルズ（アリゾナ州））、Kepler Challenge（テ・アナウ）、Madeira Island Ultra Trail（マシコ（マデイラ島））、Marathon du Mont-Blanc（シャモニー）、Mongolia Sunrise to Sunset（フブスグル国立公園）、Pikes Peak Marathon（マニトウスプリングス（コロラド州））、Routeburn Classic（グレノーキー）、Swissalpine（フリムス）、The North Face Transgrancanaria（グラン・カナリア島）、Zegama-Aizkorri（セガマ（バスク州））

**HYROX（17）**

HYROX Auckland（オークランド）、HYROX Bangkok（バンコク）、HYROX Bengaluru（ベンガルール）、HYROX Berlin（ベルリン）、HYROX Brisbane（ブリスベン）、HYROX Cape Town（ケープタウン）、HYROX Hanoi（ハノイ）、HYROX Hong Kong（香港）、HYROX Incheon（仁川）、HYROX Las Vegas（ラスベガス）、HYROX London Olympia（ロンドン）、HYROX Miami Beach（マイアミビーチ）、HYROX Paris（パリ）、HYROX San Diego（サンディエゴ）、HYROX Shanghai（上海）、HYROX Taipei（台北）、HYROX World Championships（香港）

**IRONMAN 70.3（33）**

IRONMAN 70.3 Boise（ボイジー）、IRONMAN 70.3 Boulder（ボルダー）、IRONMAN 70.3 Cairns（ケアンズ）、IRONMAN 70.3 Calgary（カルガリー）、IRONMAN 70.3 Chattanooga（チャタヌーガ）、IRONMAN 70.3 Da Nang（ダナン）、IRONMAN 70.3 Davao（ダバオ）、IRONMAN 70.3 Desaru Coast（デサル）、IRONMAN 70.3 Geelong（ジーロング）、IRONMAN 70.3 Goseong（固城）、IRONMAN 70.3 Hawaiʻi（コハラコースト（ハワイ島））、IRONMAN 70.3 Hengqin（珠海（横琴））、IRONMAN 70.3 Kenting（墾丁）、IRONMAN 70.3 La Quinta（ラキンタ）、IRONMAN 70.3 Lake George（レイクジョージ）、IRONMAN 70.3 Langkawi（ランカウイ）、IRONMAN 70.3 Laoag（ラオアグ）、IRONMAN 70.3 Lapu-Lapu（ラプラプ（セブ））、IRONMAN 70.3 Maine（オーガスタ（メイン州））、IRONMAN 70.3 Melbourne（メルボルン）、IRONMAN 70.3 Mont-Tremblant（モントランブラン）、IRONMAN 70.3 Muskoka（ハンツビル）、IRONMAN 70.3 New Zealand（タウポ）、IRONMAN 70.3 Oceanside（オーシャンサイド）、IRONMAN 70.3 Oregon（セイラム）、IRONMAN 70.3 Port Macquarie（ポートマッコーリー）、IRONMAN 70.3 Santa Cruz（サンタクルーズ）、IRONMAN 70.3 Sunshine Coast（ムールーラバ）、IRONMAN 70.3 Texas（ガルベストン）、IRONMAN 70.3 Utah（オレム）、IRONMAN 70.3 Victoria（ビクトリア）、IRONMAN 70.3 Western Australia（バッセルトン）、IRONMAN 70.3 Western Sydney（ペンリス（シドニー））

**IRONMAN Full（6）**

IRONMAN Canada-Ottawa（オタワ）、IRONMAN Jacksonville（ジャクソンビル）、IRONMAN Leeds（リーズ）、IRONMAN Montana（グレートフォールズ（モンタナ州））、IRONMAN Penghu（澎湖）、IRONMAN Valdivia（バルディビア）

**ロードのウルトラ（2）**

Spartathlon（アテネ）、Two Oceans Marathon（ケープタウン）

### バッチの記録

どのバッチも、下書き（dry run）で差分と誤りを見てから取り込み、取込後に `npm run races check` を通した。

| バッチ | 件数 | 主な情報源 | 直したこと |
|---|---|---|---|
| 01・02 UTMB | 58（29+29） | 各大会の公式（`*.utmb.world`） | Verbierは UTMB Mont-Blanc と場所と時期が近いが、別の大会と確認 |
| 03 Challenge | 23 | 各大会の公式 | Turkuの開催月を7月に修正。通常と違う距離の3大会は実際の距離を記録 |
| 04・05 マラソンと特色のある大会 | 39+41 | 各大会の公式 | 根拠の文がページに無い項目は書かなかった。Maltaは国の情報が無いので見送り |
| 06 70.3 | 33 | 第三者の一覧2つを照合 | Colomboは国の情報が無いので見送り。固城の空港は別の固城（江原道）のものだったので外した |
| 07 HYROX | 17 | 第三者の一覧。公式ページのURLは検索で確認 | Mechelenは国の情報が無いので見送り |
| 08 既存大会の補足 | 39大会に50項目 | 公式と第三者 | 5を参照 |
| 09 IRONMAN Full | 6 | 第三者の一覧2つを照合 | 一覧と突き合わせて未収録を発見 |

04以降は、記録する項目ごとに根拠の文を決め、保存した公式ページにその文が実在するかをプログラムで照合した。無ければその項目を落とした。

## 5. 既存大会の修正と補足

- 参加費：Chicago、Hong Kong、Sydney、Valencia、Western States
- 制限時間：Boston、Chicago、Hong Kong、Honolulu（制限なし）、Sydney、Valencia、Western States
- 受付の身分証など：Berlin、Boston、Chicago、Honolulu、Sydney、Lavaredo
- 必携装備の品目：Lavaredo（120K・80K）、UTMB Mont-Blanc（持っていないと失格になる品目。公式の規約）
- Sydneyの2027年大会（8月29日）を追加
- IRONMAN Fullの最寄り空港30大会（第三者の情報）
- **時差調整の向きの誤りを修正**：アイルランド、アイスランド、ポルトガル、英国の大半など、経度0度のすぐ西の開催地で、向きが逆になっていた

## 6. 主な項目の確認率（271大会）

| 項目 | 公式で確認 | 第三者の情報 | 未発表と確認 | 記録なし |
|---|---|---|---|---|
| 開催日 | 190 | 58 | 18 | 5 |
| エントリー状況 | 138 | 36 | – | 97 |
| 参加費 | 18 | 0 | – | 253 |
| 制限時間 | 86 | 0 | – | 185 |
| コース | 59 | 39 | – | 173 |
| 気温・水温 | 58 | 39 | – | 174 |
| 最寄り空港 | 0 | 63 | – | 208 |
| 受付の日時・場所 | 9 | 0 | – | 262 |

基本情報（名前、場所、公式URL）は、公式で確認209、第三者56、以前からの未確認6。追加した217大会すべてに公式URLと確認日がある。エイド、補給、機材輸送、公式ホテルは記録していない。

## 7. 特別な参加条件を確認した大会

- **健康の証明が必要**：Chianti、Everest Marathon、Firenze、Ventoux、Lavaredo、Madeira（MIUT）、Médoc、Marathon du Mont-Blanc、Monte Rosa Walserwaeg、Patagonian、Restonica、Spartathlon、Torrencial Chile、Saint Jacques、Mont-Saint-Michel、Venice。フランスの一部は、診断書ではなくPPS（フランス陸連の健康予防講習）。ほか10大会は「不要」と公式に書かれていることを確認。
- **出場資格**：IRONMAN世界選手権、UTMB Mont-Blanc、Eiger（E101）、The Championship、Hardrock、Western States、Spartathlon、Polar Night Marathon（フルは過去2年に4時間未満）など18大会。
- **必携装備**：Kepler、Zugspitz、Stubai、UTA、Tarawera、Kosciuszko、Lavaredo、UTMB Mont-Blancなど15大会。
- **競技ライセンス**：IRONMAN France、IRONMAN Italyの2大会。

一般の大会では条件を網羅的に調べていない。代わりに、申込メール、QRコード、身分証という受付の一般的な案内を出す。

### 表示の変更

- 分かっている条件を先に出す。未確認の条件は1行にまとめ、「不要という意味ではありません」と添える。以前は、未確認の1件ごとに警告が並んでいた。
- 求められることが多い条件（資格で出る大会の出場資格、フランスとイタリアの健康診断書）が未確認のときは、これまでどおり警告つきで出す。
- 第三者の情報は、開催日・エントリー・参加費なら警告つき、コースや気温なら控えめに示す。

## 8. 未確認の項目と残るリスク

- **第三者の情報の誤り**：70.3とHYROXの日程は、申し込む前に公式で確かめる必要がある。HYROX Shanghaiは、延期とした情報と2027年2月とした情報があり、特に確かめたい。
- **個別の公式ページを確認できなかったHYROXの7大会**（Bengaluru、Berlin、Cape Town、Hanoi、London Olympia、Paris、Shanghai）は、公式の大会一覧にリンクしている。
- **エントリー状況は30日で古くなる**。画面は自動で「要再確認」に変わるが、データは人が更新する。
- **新しい34の国・地域の情報**：入国条件は外務省のページ（2026-12-23）で確認した。中国は報道による。フィンランドとグリーンランドは外務省のページで確かめていない。電源、電圧、チップは一般的な知識で、出典を付けていない。
- **紹介文**は短い自作の文で、開催地の一般的な特徴を含む。
- `trail-verbier-st-bernard` は、検査で「重複かもしれない」と出続ける（別の大会と確認済み）。

## 9. データの検査

`npm run races check`：273大会、誤り0、人が確かめる点1（上のVerbier）。同じ名前の大会、国の範囲から外れた座標、期間外の日付は無い。

検査を1か所変えた。HYROXの公式の一覧ページは複数の大会で共有してよいものとし、「同じ公式ページ＝重複」の判定から外した。

## 10. テスト

| | 結果 |
|---|---|
| 型検査・lint | 誤りなし |
| 単体テスト | 526件すべて成功 |
| 本番ビルド | 成功 |
| E2E | 137件成功、1件スキップ |
| 全大会ページ | 273ページすべて開き、「大会の情報」と「渡航の基本」が出る（終了2大会を除く） |

大会数を固定値で書いていたテスト（「ドイツは3件」など）は、データから数えるように直した。確かめる内容は減らしていない。ただし地図のテストは、マーカーの数の一致から、大会数の7割を超えて大会数未満であることに緩めた。同じ街の大会は1つのマーカーにまとまるため。

## 11. 性能

| | 値 |
|---|---|
| 大会一覧データ（圧縮後） | 7KB → 約30KB |
| `/races` の読み込み完了（手元の本番ビルド） | 0.5秒、通信量110KB |
| ホームの読み込み完了 | 0.9秒 |
| 検索の反映 | 0.4秒（入力待ちを含む） |
| 地図の表示 | 0.3秒（マーカー236個） |
| ビルド時間 | 約80秒 |

変更前の画面の時間は測っていないので、比べられるのはデータ量だけ。一覧は60大会ずつ表示する既存の仕組みのままで動く。300大会を大きく超えるときは、一覧データを画面ごとに分けて読む必要が出る。

## 12. 更新の手順

1. **週1回・10分**：`npm run races review`。急ぐ順に、確かめる項目と公式URLが出る。上から10〜20件を見る。
2. 公式ページを開き、変わった項目だけを取込ファイルに書く（書き方は [RACE_DATA_SPEC.md](./RACE_DATA_SPEC.md) の7）。
3. `npm run races import <ファイル>` で差分を見て、よければ末尾に `ok` を付ける。
4. `npm run races check` と `npm test`。
5. **月1回**：`npm run races links run` でリンク切れを確かめる。
6. **70.3とHYROX**：人がブラウザで公式の一覧を見て、日付が合っていれば出典を公式URLに変え、`confirmed` にする。33+17+6件。
7. 大会が終わったら、公式の発表を待って翌年を足す。未発表なら `未発表` と書く。

自動の定期取得は動かしていない。

## 13. 300大会以上への計画

あと30大会ほど。順番は、確かめやすさと日本からの行きやすさで決めた。

1. **56大会を公式で確認する**（人がブラウザで）。件数を増やすより先。
2. **国の情報を足して載せる**：ベルギー（IRONMAN Belgium、Brussels、HYROX Mechelen）、スリランカ（70.3 Colombo）、マルタ、セルビア、モロッコ。
3. **70.3の残り**：欧州33大会、中南米など。一覧は手元にあり、公式URLの確認が要る。
4. **人が読む必要のあるマラソン**：Melbourne、Auckland、Queenstown、Istanbul、Athens、Sevilla、Perth、Phuket、Ho Chi Minh City、Great Ocean Road、Loch Ness、Philadelphia、Maui。
5. **ウルトラと砂漠**：Tor des Géants、Grand Raid Réunion、Marathon des Sables、Leadville 100、Badwater 135、Ultra-Trail Cape Town。
6. **次の開催日が出たら**：Munich、Kuala Lumpur、Beijing、Luang Prabang。

載せなかった大会：外務省の危険情報がレベル2以上の地域（UAE、ヨルダン、オマーン、イスラエル、タイ深南部のBetong、ケニアのLewa）。公式サイトが乗っ取られているか無関係な内容だった大会（Angkor、Fiji、Kaohsiung、Guamなど）。日本国内の大会は、このサービスの対象（海外遠征）から外れるので足していない。
