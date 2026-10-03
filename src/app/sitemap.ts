import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://hattrick-lineup.vercel.app';
  const now = new Date();

  return [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1.0,
      alternates: {
        languages: {
          en: `${baseUrl}/?lang=en`,
          bs: `${baseUrl}/?lang=bs`,
          de: `${baseUrl}/?lang=de`,
          es: `${baseUrl}/?lang=es`,
          fr: `${baseUrl}/?lang=fr`,
          'x-default': baseUrl,
        },
      },
    },
  ];
}
