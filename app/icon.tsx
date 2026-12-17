import { ImageResponse } from 'next/og';
import { AppIcon } from '@/lib/brand-image';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

/** App icon (PWA / Android home screen). */
export default function Icon() {
  return new ImageResponse(<AppIcon />, size);
}
