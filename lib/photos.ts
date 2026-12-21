import photos from '../data/race-photos.json';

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

/** Keyed by race slug. Written from data/races/ by `npm run races build`. */
export const RACE_PHOTOS: Record<string, Photo> = photos;

/** Every photo once, for the credits list. */
export function allPhotos(): Photo[] {
  const all = [HERO_PHOTO, STORY_PHOTO, ...Object.values(RACE_PHOTOS)];
  return [...new Map(all.map((photo) => [photo.image, photo])).values()];
}
