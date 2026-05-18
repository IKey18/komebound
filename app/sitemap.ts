import { MetadataRoute } from 'next';
import { RACES } from '@/lib/races';

const BASE = (() => {
  const url = process.env.NEXT_PUBLIC_APP_URL ?? '';
  return url.startsWith('http://localhost') ? 'https://raceready.app' : (url || 'https://raceready.app');
})();

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: BASE,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${BASE}/races`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...RACES.map((race) => ({
      url: `${BASE}/races/${race.slug}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}
