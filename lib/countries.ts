/**
 * Static travel facts per host country, for a traveller on a Japanese passport.
 *
 * Entry rules change, so every entry carries an official link and the UI shows the
 * "as of" date. Everything here is the kind of fact that changes on the scale of years
 * (currency, plugs, emergency numbers); anything faster-moving belongs to the generated
 * plan, which searches the web.
 */
export const COUNTRY_INFO_AS_OF = '2026年12月';

export interface CountryInfo {
  nameJa: string;
  /** Default IANA zone; races in multi-zone countries override it in race-travel.ts. */
  timeZone: string;
  currency: { code: string; nameJa: string };
  plugs: string[];
  voltage: string;
  /** Whether a Japanese (type A) plug fits without an adapter. */
  japanesePlugFits: boolean;
  /** summary: the rule; action: the one thing to do, for the prep timeline. */
  entry: { summary: string; action: string; url: string };
  emergency: string;
  tipping: string;
  drivesOnLeft: boolean;
}

const SCHENGEN_ENTRY = {
  summary:
    'シェンゲン協定国。180日間で90日以内の短期滞在はビザ不要。入出国時に EES（顔写真・指紋の登録）あり。ETIAS（事前渡航認証）は導入予定のため出発前に要確認',
  action: 'ビザ不要。ETIAS の導入状況を公式で確認',
  url: 'https://travel-europe.europa.eu/',
};

const EURO = { code: 'EUR', nameJa: 'ユーロ' };
const EU_PLUGS = { plugs: ['C', 'F'], voltage: '230V', japanesePlugFits: false };
const EU_TIPPING = 'レストランは端数の切り上げ〜5–10%程度。必須ではない';

export const COUNTRIES: Record<string, CountryInfo> = {
  USA: {
    nameJa: 'アメリカ',
    timeZone: 'America/New_York',
    currency: { code: 'USD', nameJa: '米ドル' },
    plugs: ['A', 'B'],
    voltage: '120V',
    japanesePlugFits: true,
    entry: {
      summary: 'ESTA（電子渡航認証）が必要。90日以内の観光・大会参加はビザ不要',
      action: 'ESTA を申請（承認まで最大72時間）',
      url: 'https://esta.cbp.dhs.gov/',
    },
    emergency: '911',
    tipping: 'レストランは18–20%、タクシー・配車は15–20%が目安',
    drivesOnLeft: false,
  },
  France: {
    nameJa: 'フランス',
    timeZone: 'Europe/Paris',
    currency: EURO,
    ...EU_PLUGS,
    entry: SCHENGEN_ENTRY,
    emergency: '112',
    tipping: 'サービス料込みが基本。良いサービスに端数〜5%程度',
    drivesOnLeft: false,
  },
  Spain: {
    nameJa: 'スペイン',
    timeZone: 'Europe/Madrid',
    currency: EURO,
    ...EU_PLUGS,
    entry: SCHENGEN_ENTRY,
    emergency: '112',
    tipping: EU_TIPPING,
    drivesOnLeft: false,
  },
  Germany: {
    nameJa: 'ドイツ',
    timeZone: 'Europe/Berlin',
    currency: EURO,
    ...EU_PLUGS,
    entry: SCHENGEN_ENTRY,
    emergency: '112',
    tipping: '会計時に5–10%を上乗せして伝えるのが一般的',
    drivesOnLeft: false,
  },
  Italy: {
    nameJa: 'イタリア',
    timeZone: 'Europe/Rome',
    currency: EURO,
    plugs: ['C', 'F', 'L'],
    voltage: '230V',
    japanesePlugFits: false,
    entry: SCHENGEN_ENTRY,
    emergency: '112',
    tipping: 'コペルト（席料）が加算されることが多い。チップは任意',
    drivesOnLeft: false,
  },
  Austria: {
    nameJa: 'オーストリア',
    timeZone: 'Europe/Vienna',
    currency: EURO,
    ...EU_PLUGS,
    entry: SCHENGEN_ENTRY,
    emergency: '112',
    tipping: '5–10%を上乗せして伝えるのが一般的',
    drivesOnLeft: false,
  },
  Portugal: {
    nameJa: 'ポルトガル',
    timeZone: 'Europe/Lisbon',
    currency: EURO,
    ...EU_PLUGS,
    entry: SCHENGEN_ENTRY,
    emergency: '112',
    tipping: EU_TIPPING,
    drivesOnLeft: false,
  },
  Denmark: {
    nameJa: 'デンマーク',
    timeZone: 'Europe/Copenhagen',
    currency: { code: 'DKK', nameJa: 'デンマーク・クローネ' },
    plugs: ['C', 'F', 'K'],
    voltage: '230V',
    japanesePlugFits: false,
    entry: SCHENGEN_ENTRY,
    emergency: '112',
    tipping: 'サービス料込み。チップは不要',
    drivesOnLeft: false,
  },
  Sweden: {
    nameJa: 'スウェーデン',
    timeZone: 'Europe/Stockholm',
    currency: { code: 'SEK', nameJa: 'スウェーデン・クローナ' },
    ...EU_PLUGS,
    entry: SCHENGEN_ENTRY,
    emergency: '112',
    tipping: '不要。良いサービスに端数程度。キャッシュレス化が進み現金不可の店も多い',
    drivesOnLeft: false,
  },
  Estonia: {
    nameJa: 'エストニア',
    timeZone: 'Europe/Tallinn',
    currency: EURO,
    ...EU_PLUGS,
    entry: SCHENGEN_ENTRY,
    emergency: '112',
    tipping: EU_TIPPING,
    drivesOnLeft: false,
  },
  Netherlands: {
    nameJa: 'オランダ',
    timeZone: 'Europe/Amsterdam',
    currency: EURO,
    ...EU_PLUGS,
    entry: SCHENGEN_ENTRY,
    emergency: '112',
    tipping: EU_TIPPING,
    drivesOnLeft: false,
  },
  Switzerland: {
    nameJa: 'スイス',
    timeZone: 'Europe/Zurich',
    currency: { code: 'CHF', nameJa: 'スイス・フラン' },
    plugs: ['C', 'J'],
    voltage: '230V',
    japanesePlugFits: false,
    entry: SCHENGEN_ENTRY,
    emergency: '112（救急 144）',
    tipping: 'サービス料込み。端数の切り上げ程度',
    drivesOnLeft: false,
  },
  UK: {
    nameJa: 'イギリス',
    timeZone: 'Europe/London',
    currency: { code: 'GBP', nameJa: '英ポンド' },
    plugs: ['G'],
    voltage: '230V',
    japanesePlugFits: false,
    entry: {
      summary: 'ETA（電子渡航認証）が必要。6か月以内の短期滞在はビザ不要',
      action: 'UK ETA を申請',
      url: 'https://www.gov.uk/guidance/apply-for-an-electronic-travel-authorisation-eta',
    },
    emergency: '999 / 112',
    tipping: 'レストランは10–12.5%。サービス料が含まれていれば不要',
    drivesOnLeft: true,
  },
  Australia: {
    nameJa: 'オーストラリア',
    timeZone: 'Australia/Sydney',
    currency: { code: 'AUD', nameJa: '豪ドル' },
    plugs: ['I'],
    voltage: '230V',
    japanesePlugFits: false,
    entry: {
      summary: 'ETA（サブクラス601）が必要。公式「Australian ETA」アプリで申請。食品・サプリの持ち込みは厳格に申告',
      action: 'ETA（サブクラス601）を申請',
      url: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/electronic-travel-authority-601',
    },
    emergency: '000',
    tipping: '不要。特に良いサービスに10%程度',
    drivesOnLeft: true,
  },
  'New Zealand': {
    nameJa: 'ニュージーランド',
    timeZone: 'Pacific/Auckland',
    currency: { code: 'NZD', nameJa: 'NZドル' },
    plugs: ['I'],
    voltage: '230V',
    japanesePlugFits: false,
    entry: {
      summary: 'NZeTA（電子渡航認証）と観光税 IVL の支払いが必要。3か月以内はビザ不要。食品の持ち込み申告は厳格',
      action: 'NZeTA を申請し IVL を支払う',
      url: 'https://www.immigration.govt.nz/new-zealand-visas/visas/visa/nzeta',
    },
    emergency: '111',
    tipping: '不要',
    drivesOnLeft: true,
  },
  Mexico: {
    nameJa: 'メキシコ',
    timeZone: 'America/Mexico_City',
    currency: { code: 'MXN', nameJa: 'メキシコ・ペソ' },
    plugs: ['A', 'B'],
    voltage: '127V',
    japanesePlugFits: true,
    entry: {
      summary: '180日以内の観光はビザ不要。入国時に滞在日数を確認される',
      action: 'ビザ不要。パスポートの残存期間を確認',
      url: 'https://www.inm.gob.mx/',
    },
    emergency: '911',
    tipping: 'レストランは10–15%',
    drivesOnLeft: false,
  },
  Brazil: {
    nameJa: 'ブラジル',
    timeZone: 'America/Sao_Paulo',
    currency: { code: 'BRL', nameJa: 'レアル' },
    plugs: ['N', 'C'],
    voltage: '127V / 220V（地域で異なる）',
    japanesePlugFits: false,
    entry: {
      summary: '90日以内の短期滞在はビザ不要（2023年9月から）',
      action: 'ビザ不要。パスポートの残存期間を確認',
      url: 'https://www.gov.br/mre/pt-br',
    },
    emergency: '190（警察） / 192（救急）',
    tipping: '10%のサービス料が加算されることが多い',
    drivesOnLeft: false,
  },
  'South Africa': {
    nameJa: '南アフリカ',
    timeZone: 'Africa/Johannesburg',
    currency: { code: 'ZAR', nameJa: 'ランド' },
    plugs: ['M', 'N', 'C'],
    voltage: '230V',
    japanesePlugFits: false,
    entry: {
      summary: '90日以内の観光はビザ不要。パスポートに未使用の査証欄が見開き2ページ以上必要',
      action: 'ビザ不要。パスポートの空き査証欄（見開き2ページ）を確認',
      url: 'https://www.dha.gov.za/',
    },
    emergency: '10111（警察） / 10177（救急） / 携帯から112',
    tipping: 'レストランは10–15%',
    drivesOnLeft: true,
  },
  Singapore: {
    nameJa: 'シンガポール',
    timeZone: 'Asia/Singapore',
    currency: { code: 'SGD', nameJa: 'シンガポール・ドル' },
    plugs: ['G'],
    voltage: '230V',
    japanesePlugFits: false,
    entry: {
      summary: '30日以内はビザ不要。到着前3日以内に SG Arrival Card（電子入国カード）を提出',
      action: 'SG Arrival Card を到着3日前から提出',
      url: 'https://eservices.ica.gov.sg/sgarrivalcard/',
    },
    emergency: '999（警察） / 995（救急）',
    tipping: '不要（サービス料10%込みが多い）',
    drivesOnLeft: true,
  },
  Malaysia: {
    nameJa: 'マレーシア',
    timeZone: 'Asia/Kuala_Lumpur',
    currency: { code: 'MYR', nameJa: 'リンギット' },
    plugs: ['G'],
    voltage: '240V',
    japanesePlugFits: false,
    entry: {
      summary: '90日以内はビザ不要。到着前3日以内に MDAC（デジタル入国カード）の登録が必要',
      action: 'MDAC を到着3日前から登録',
      url: 'https://imigresen-online.imi.gov.my/mdac/main',
    },
    emergency: '999',
    tipping: '不要（サービス料込みが多い）',
    drivesOnLeft: true,
  },
  Vietnam: {
    nameJa: 'ベトナム',
    timeZone: 'Asia/Ho_Chi_Minh',
    currency: { code: 'VND', nameJa: 'ベトナム・ドン' },
    plugs: ['A', 'C'],
    voltage: '220V',
    japanesePlugFits: true,
    entry: {
      summary:
        '45日以内はビザ不要。到着前のオンライン入国申告は対象空港が広がっており、必須かどうかは時期で変わるため、登録しておくと安全',
      action: '入国申告（Pre-Arrival）を到着3日前から登録',
      url: 'https://prearrival.immigration.gov.vn/',
    },
    emergency: '113（警察） / 115（救急）',
    tipping: '不要（高級店はサービス料込みが多い）',
    drivesOnLeft: false,
  },
  Philippines: {
    nameJa: 'フィリピン',
    timeZone: 'Asia/Manila',
    currency: { code: 'PHP', nameJa: 'フィリピン・ペソ' },
    plugs: ['A', 'B', 'C'],
    voltage: '220V',
    japanesePlugFits: true,
    entry: {
      summary: '30日以内はビザ不要。出発前72時間以内に eTravel の登録が必要',
      action: 'eTravel を出発72時間前から登録',
      url: 'https://etravel.gov.ph/',
    },
    emergency: '911',
    tipping: 'サービス料がなければ5–10%程度',
    drivesOnLeft: false,
  },
  'South Korea': {
    nameJa: '韓国',
    timeZone: 'Asia/Seoul',
    currency: { code: 'KRW', nameJa: 'ウォン' },
    plugs: ['C', 'F'],
    voltage: '220V',
    japanesePlugFits: false,
    entry: {
      summary: '90日以内はビザ不要。K-ETA は日本国籍に一時免除措置あり（期限は公式で要確認）。e-Arrival Card の事前登録が可能',
      action: 'K-ETA の免除期限を確認',
      url: 'https://www.k-eta.go.kr/',
    },
    emergency: '112（警察） / 119（救急）',
    tipping: '不要',
    drivesOnLeft: false,
  },
  Taiwan: {
    nameJa: '台湾',
    timeZone: 'Asia/Taipei',
    currency: { code: 'TWD', nameJa: '台湾ドル' },
    plugs: ['A', 'B'],
    voltage: '110V',
    japanesePlugFits: true,
    entry: {
      summary: '90日以内はビザ不要。オンライン入国カード（TWAC）の登録が必須で、入国日の7日前からできる。紙の入国カードは廃止',
      action: 'オンライン入国カード（TWAC）の登録が必須。入国日の7日前から登録できる',
      url: 'https://twac.immigration.gov.tw/',
    },
    emergency: '110（警察） / 119（救急）',
    tipping: '不要（サービス料10%込みが多い）',
    drivesOnLeft: false,
  },
  'Hong Kong': {
    nameJa: '香港',
    timeZone: 'Asia/Hong_Kong',
    currency: { code: 'HKD', nameJa: '香港ドル' },
    plugs: ['G'],
    voltage: '220V',
    japanesePlugFits: false,
    entry: {
      summary: '90日以内はビザ不要',
      action: 'ビザ不要。パスポートの残存期間を確認',
      url: 'https://www.immd.gov.hk/',
    },
    emergency: '999',
    tipping: '不要（サービス料10%込みが多い）',
    drivesOnLeft: true,
  },
  Japan: {
    nameJa: '日本',
    timeZone: 'Asia/Tokyo',
    currency: { code: 'JPY', nameJa: '円' },
    plugs: ['A', 'B'],
    voltage: '100V',
    japanesePlugFits: true,
    entry: { summary: '国内大会のため手続き不要', action: '手続き不要', url: 'https://www.anzen.mofa.go.jp/' },
    emergency: '110（警察） / 119（救急）',
    tipping: '不要',
    drivesOnLeft: true,
  },
};

export function countryInfo(country: string): CountryInfo | undefined {
  return COUNTRIES[country];
}
