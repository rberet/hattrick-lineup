import { FORMATIONS as FORMATION_DEFS } from './formations';

// Single source of truth for site-wide SEO constants (metadata, JSON-LD,
// robots, sitemap, manifest). Override the URL per deployment with
// NEXT_PUBLIC_SITE_URL (e.g. a custom domain) without touching the code.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://hattrick-lineup.vercel.app').replace(/\/+$/, '');

export const SITE_NAME = 'Hattrick Lineup Assistant';

export const SITE_TITLE = 'Hattrick Lineup Assistant – Lineup Builder & Match Predictor';

export const SITE_DESCRIPTION =
  'Free Hattrick lineup builder: auto-optimize your XI, see real-time team ratings, predict matches with xG and audit your squad. Import CHPP XML, CSV or JSON.';

export const SITE_LONG_DESCRIPTION =
  'Free, browser-based Hattrick lineup builder with tactic-aware auto-optimize, real-time 7-sector team ratings, a Poisson match predictor, formation comparison, squad audit, training and staff advisors. Import players via CHPP XML, CSV or JSON and export BBCode lineups.';

// Bump when the public content (features, FAQ, llms.txt) materially changes.
export const CONTENT_LAST_MODIFIED = '2026-12-13';

export const REPO_URL = 'https://github.com/rberet/hattrick-lineup';
export const OG_IMAGE = '/og-image.png';

export const AUTHOR = {
  name: 'Adi Glibanović - Redberet',
  url: 'https://rberet.com',
  email: 'rberet@rberet.com',
} as const;

export const PUBLISHER = {
  name: 'Ariona RB',
  url: 'https://ariona.tech',
} as const;

export const LOCATION = {
  locality: 'Lukavac',
  country: 'BA',
  countryName: 'Bosnia and Herzegovina',
} as const;

export const SUPPORTED_LANGUAGES = ['en', 'bs', 'de', 'fr', 'es'] as const;

// Derived from the engine's formation list so SEO copy can never drift from it.
export const FORMATION_NAMES: string[] = FORMATION_DEFS.map((f) => f.name);
