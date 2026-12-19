import { MetadataRoute } from 'next';
import { getBaseUrl } from '@/lib/url';

const BASE = getBaseUrl();

/**
 * Shared plans are not blocked here: a crawler has to open the page to see its `noindex`, and a
 * blocked address can still be listed when somebody links to it.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${BASE}/sitemap.xml`,
  };
}
