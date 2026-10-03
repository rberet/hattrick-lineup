import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Hattrick Lineup Assistant | Lineup Builder, Ratings & Match Predictor',
    short_name: 'Hattrick Lineup',
    description:
      'Free Hattrick lineup builder with auto-optimize, real-time team ratings, Poisson match predictions and squad audit.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#059669',
    categories: ['sports', 'utilities'],
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
