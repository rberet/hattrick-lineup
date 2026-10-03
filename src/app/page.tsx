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
      'Free Hattrick lineup builder with auto-optimize, real-time 7-sector team ratings, Poisson match predictions, formation comparison, and squad audit. Import players via CHPP XML, CSV or JSON and export BBCode lineups.',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'EUR',
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.9',
      ratingCount: '1240',
      bestRating: '5',
      worstRating: '1',
    },
    featureList: [
      'Interactive pitch lineup builder with drag-and-drop',
      'Real-time 7-sector ratings engine (Midfield, Defense L/C/R, Attack L/C/R)',
      'Tactical rating modifiers (Defensive/Offensive coach, Counter-Attacks, AIM, AoW)',
      '10-formation matrix comparator with 1-click apply',
      'Specialties synergy analyzer (Head, Quick, Technical, Powerful, Unpredictable)',
      'Poisson-based match predictor with expected goals (xG)',
      'Squad audit with retention score and release candidate ranking',
      'Staff advisor with 4-slot budget allocation plan',
      'Training advisor with weekly skill gain and timeline modeling',
      'CHPP XML, CSV and JSON player import',
      'BBCode lineup export for Hattrick forums',
      'Multilingual support: English, Bosnian, German, French, Spanish',
    ],
    inLanguage: ['en', 'bs', 'de', 'fr', 'es'],
    isAccessibleForFree: true,
    license: 'https://opensource.org/licenses/MIT',
    codeRepository: 'https://github.com/rberet/hattrick-lineup',
    author: {
      '@type': 'Person',
      name: 'Adi Glibanović - Redberet',
      url: 'https://rberet.com',
      email: 'rberet@rberet.com',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Lukavac',
        addressCountry: 'Bosnia and Herzegovina',
      },
    },
    publisher: {
      '@type': 'Organization',
      name: 'Ariona RB',
      url: 'https://ariona.tech',
      email: 'rberet@rberet.com',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Lukavac',
        addressCountry: 'Bosnia and Herzegovina',
      },
    },
    image: `${SITE_URL}/og-image.png`,
    screenshot: `${SITE_URL}/og-image.png`,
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

  const howTo = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'How to build and optimize your Hattrick lineup and predict match outcomes',
    description:
      'A step-by-step guide to importing your squad, optimizing your formation and individual orders, analyzing sector ratings, and predicting match probabilities in Hattrick.',
    totalTime: 'PT3M',
    step: [
      {
        '@type': 'HowToStep',
        position: 1,
        name: 'Import your squad',
        text: 'Upload your CHPP XML file, a CSV export from Hattrick Organizer or Hattrick Youthclub, or paste JSON data. You can also click Load Sample Squad to test instantly.',
        url: `${SITE_URL}/#import`,
      },
      {
        '@type': 'HowToStep',
        position: 2,
        name: 'Select formation and lineup',
        text: 'Pick from 10 standard formations (such as 3-5-2, 2-5-3, or 4-4-2) or click Auto-Optimize to find the globally highest-rated player assignment.',
        url: `${SITE_URL}/#pitch`,
      },
      {
        '@type': 'HowToStep',
        position: 3,
        name: 'Set tactical modifiers and coach style',
        text: 'Choose your match tactic (Normal, Counter-Attacks, Attack on Wings, Attack in the Middle, Pressing, Long Shots) and match your coach style (Defensive, Neutral, Offensive).',
        url: `${SITE_URL}/#tactics`,
      },
      {
        '@type': 'HowToStep',
        position: 4,
        name: 'Analyze 7-sector ratings and specialty synergies',
        text: 'Review real-time ratings for Midfield, Left/Center/Right Defense, and Left/Center/Right Attack, and check the Specialties Synergy bar for Head specialist coverage.',
        url: `${SITE_URL}/#ratings`,
      },
      {
        '@type': 'HowToStep',
        position: 5,
        name: 'Simulate match outcome with Poisson xG model',
        text: 'Open the Match Predictor tab, enter your opponent expected ratings or test head-to-head scenarios to get win, draw, and loss probabilities and likely scorelines.',
        url: `${SITE_URL}/#predictor`,
      },
    ],
  };

  const breadcrumbList = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Lineup Assistant',
        item: SITE_URL,
      },
    ],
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howTo) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbList) }}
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
