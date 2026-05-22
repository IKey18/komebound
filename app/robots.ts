import { MetadataRoute } from 'next';
import { getBaseUrl } from '@/lib/url';

const BASE = getBaseUrl();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${BASE}/sitemap.xml`,
  };
}
