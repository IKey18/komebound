/**
 * Photos, all under the Unsplash licence (free to use, served from images.unsplash.com).
 *
 * Race photos show the host city or region, never the event itself: `place` is the location
 * given on the photo's Unsplash page and is used as alt text, so add one only when that page
 * confirms the place. Races without a confirmed photo simply have none.
 */
export interface Photo {
  /** images.unsplash.com id, without the `photo-` prefix. */
  image: string;
  /** unsplash.com/photos/<page> */
  page: string;
  author: string;
  place: string;
  /** CSS object-position, when the subject is off centre. */
  position?: string;
}

export function photoUrl(photo: Photo, width: number): string {
  return `https://images.unsplash.com/photo-${photo.image}?w=${width}&q=75&auto=format&fit=crop`;
}

export const HERO_PHOTO: Photo = {
  image: '1776842035508-ddcdccf93406',
  page: '_y6HrArB0LY',
  author: 'Margo Evardson',
  place: 'イタリア・アマルフィ海岸の海沿いの道を走るロードバイク',
};

export const STORY_PHOTO: Photo = {
  image: '1632117078049-0308fc7b3537',
  page: 'p4TbSsdusb4',
  author: 'Bill Fairs',
  place: 'ニュージーランド・オークランドの坂道を走るランナー',
};

const SINGAPORE: Photo = {
  image: '1686455746257-7f063846e3cb',
  page: '8QBA9JFdA9I',
  author: 'VacationTravelInsider .com',
  place: 'シンガポールのマリーナ湾',
};

/** Keyed by race slug. */
export const RACE_PHOTOS: Record<string, Photo> = {
  'hong-kong-marathon': {
    image: '1518599807935-37015b9cefcb',
    page: 'WMSvsWzhM0g',
    author: 'Ruslan Bardash',
    place: '香港の高層ビル街とビクトリア湾',
  },
  'ironman-new-zealand': {
    image: '1677124103535-3b61b500c07d',
    page: 'Wa2oMW3GyN0',
    author: 'Leonie Clough',
    place: 'ニュージーランドのタウポ湖',
  },
  'seoul-marathon': {
    image: '1601621915196-2621bfb0cd6e',
    page: 'xVFS3meofYM',
    author: 'Zequn Gui',
    place: 'ソウルの街を流れる清渓川',
  },
  'london-marathon': {
    image: '1599676603816-0f92b2d713d2',
    page: 'UJiIuat1hZ0',
    author: "Bush 'o' Graphy",
    place: 'ロンドンのタワーブリッジ',
  },
  'boston-marathon': {
    image: '1565127803082-69dd82351360',
    page: '8nA_iHrxHIo',
    author: 'jacob Licht',
    place: 'ボストンの街並みと川',
  },
  'ironman-vietnam': {
    image: '1674296067534-0f9769040781',
    page: 'w_0Dk0_JN3A',
    author: 'Thach Tran',
    place: 'ベトナム・ダナンの海岸線',
  },
  'ironman-lanzarote': {
    image: '1651570888736-126a600d4b29',
    page: 'wQNBZ7apZ38',
    author: 'Giorgia Romiti',
    place: 'スペイン・ランサローテ島の海岸',
  },
  'ironman-cairns': {
    image: '1706846414907-f666c147698a',
    page: 'f9lLgVBwwMk',
    author: 'Sheila C',
    place: 'オーストラリア・ケアンズの水辺',
  },
  'gold-coast-marathon': {
    image: '1626070191915-0ae0d9089132',
    page: 'DXj9NTl_LGE',
    author: 'City of Gold Coast',
    place: 'オーストラリア・ゴールドコーストの海岸',
  },
  'utmb-mont-blanc': {
    image: '1637097142771-09880c976b1f',
    page: 'SJnI6him8gY',
    author: 'Raymond RUTJES',
    place: 'フランス・シャモニーのラック・ブラン',
  },
  'sydney-marathon': {
    image: '1624138784614-87fd1b6528f8',
    page: 'JmuyB_LibRo',
    author: 'Caleb',
    place: 'シドニーのハーバーブリッジとオペラハウス',
  },
  'ironman-copenhagen': {
    image: '1761408631616-28be60406669',
    page: 'rgoK-w86-RI',
    author: 'Bob Jenkin',
    place: 'コペンハーゲンの港沿いの街並み',
  },
  'berlin-marathon': {
    image: '1552553302-9211bf7f7053',
    page: 'TK5I5L5JGxY',
    author: 'Adam Vradenburg',
    place: 'ベルリンの森を抜ける大通りとテレビ塔',
  },
  'chicago-marathon': {
    image: '1763580929697-89f582c99e11',
    page: '66tN94LR_4E',
    author: 'jewad alnabi',
    place: '秋のシカゴの街並み',
  },
  'amsterdam-marathon': {
    image: '1534351590666-13e3e96b5017',
    page: 'QRtym77B6xk',
    author: 'Adrien Olichon',
    place: 'アムステルダムの運河',
  },
  'nyc-marathon': {
    image: '1467521335787-2f0fc0f0e9a0',
    page: '-sQ4FsomXEs',
    author: 'Alexander Rotker',
    place: 'ニューヨークのブルックリン橋',
  },
  'ironman-malaysia': {
    image: '1669812849320-283db1bf8216',
    page: 'M_JGvTZUFTY',
    author: 'Simon Wiedensohler',
    place: 'マレーシア・ランカウイ島の山とスカイブリッジ',
  },
  'hyrox-singapore': SINGAPORE,
  'singapore-marathon': SINGAPORE,
  'honolulu-marathon': {
    image: '1507876466758-bc54f384809c',
    page: 'VxFQCqaI7pk',
    author: 'AussieActive',
    place: 'ホノルルのワイキキビーチとダイヤモンドヘッド',
  },
  'valencia-marathon': {
    image: '1744611023525-7af58cd904c9',
    page: 'xSmwVBY-RW8',
    author: 'Domenico Adornato',
    place: 'スペイン・バレンシアの芸術科学都市',
  },
  'taipei-marathon': {
    image: '1609147110688-83b5fd1288e8',
    page: 'qhu2nFWqVEU',
    author: 'Vas',
    place: '台北の街並みと台北101',
  },
};

/** Every photo once, for the credits list. */
export function allPhotos(): Photo[] {
  return [...new Set([HERO_PHOTO, STORY_PHOTO, ...Object.values(RACE_PHOTOS)])];
}
