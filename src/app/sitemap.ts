import type { MetadataRoute } from 'next';
import { CONTENT_LAST_MODIFIED, OG_IMAGE, SITE_URL } from '@/lib/site';

// Single-page app: one canonical URL. The language is switched client-side,
// so no hreflang alternates are listed (they would point at duplicate HTML).
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: new Date(CONTENT_LAST_MODIFIED),
      changeFrequency: 'monthly',
      priority: 1.0,
      images: [`${SITE_URL}${OG_IMAGE}`],
    },
  ];
}
