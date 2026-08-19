import { HomeClient } from '@/components/HomeClient';
import { SeoContent } from '@/components/SeoContent';
import { FAQ } from '@/lib/faq-data';

const SITE_URL = 'https://hattrick-lineup.vercel.app';

function StructuredData() {
  const webApplication = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Hattrick Lineup Assistant',
    url: SITE_URL,
    applicationCategory: 'SportsApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript. Works in any modern browser.',
    description:
      'Free Hattrick lineup builder with auto-optimize, real-time team ratings, match predictions and squad audit. Import players via CHPP XML, CSV or JSON and export BBCode lineups.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
    },
    featureList: [
      'Interactive drag-and-drop lineup builder',
      'Tactic-aware auto-optimize and best formation finder',
      'Real-time midfield, defense and attack team ratings',
      'Poisson-based match predictor with expected goals',
      'Squad audit with release candidate ranking',
      'CHPP XML, CSV and JSON player import',
      'BBCode lineup export for Hattrick forums',
      'Multilingual: English, Bosnian, German, French, Spanish',
    ],
    inLanguage: ['en', 'bs', 'de', 'fr', 'es'],
    isAccessibleForFree: true,
    license: 'https://opensource.org/licenses/MIT',
    codeRepository: 'https://github.com/rberet/hattrick-lineup',
    author: {
      '@type': 'Person',
      name: 'rberet',
      url: 'https://github.com/rberet',
    },
    image: `${SITE_URL}/og-image.png`,
  };

  const faqPage = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webApplication) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPage) }}
      />
    </>
  );
}

export default function Home() {
  return (
    <>
      <StructuredData />
      <HomeClient />
      <SeoContent />
    </>
  );
}
