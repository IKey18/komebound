import { MetadataRoute } from 'next';

const BASE = (() => {
  const url = process.env.NEXT_PUBLIC_APP_URL ?? '';
  return url.startsWith('http://localhost') ? 'https://raceready.app' : (url || 'https://raceready.app');
})();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${BASE}/sitemap.xml`,
  };
}
