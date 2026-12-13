import { HomeClient } from '@/components/HomeClient';
import { SeoContent } from '@/components/SeoContent';
import { FAQ } from '@/lib/faq-data';
import {
  AUTHOR,
  CONTENT_LAST_MODIFIED,
  FORMATION_NAMES,
  LOCATION,
  OG_IMAGE,
  PUBLISHER,
  REPO_URL,
  SITE_LONG_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  SUPPORTED_LANGUAGES,
} from '@/lib/site';

const ID = {
  website: `${SITE_URL}/#website`,
  webpage: `${SITE_URL}/#webpage`,
  app: `${SITE_URL}/#app`,
  person: `${SITE_URL}/#author`,
  organization: `${SITE_URL}/#organization`,
  faq: `${SITE_URL}/#faq`,
  howto: `${SITE_URL}/#howto`,
  image: `${SITE_URL}/#primaryimage`,
};

const address = {
  '@type': 'PostalAddress',
  addressLocality: LOCATION.locality,
  addressCountry: LOCATION.country,
};

/**
 * One connected JSON-LD @graph (WebSite → WebPage → WebApplication, with
 * Person/Organization entities, FAQPage and HowTo). Linked @ids let search
 * engines and AI answer engines resolve the entities unambiguously.
 * Only verifiable facts are included - no self-assigned ratings or reviews.
 */
function buildStructuredData() {
  const formations = FORMATION_NAMES.join(', ');

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': ID.website,
        url: SITE_URL,
        name: SITE_NAME,
        alternateName: ['Hattrick Assistant', 'Hattrick Lineup Builder', 'HT Lineup Assistant'],
        description: SITE_LONG_DESCRIPTION,
        inLanguage: 'en',
        publisher: { '@id': ID.organization },
        creator: { '@id': ID.person },
      },
      {
        '@type': 'WebPage',
        '@id': ID.webpage,
        url: SITE_URL,
        name: 'Hattrick Lineup Builder, Team Ratings Calculator & Match Predictor',
        description: SITE_LONG_DESCRIPTION,
        inLanguage: 'en',
        isPartOf: { '@id': ID.website },
        about: { '@id': ID.app },
        mainEntity: { '@id': ID.app },
        primaryImageOfPage: { '@id': ID.image },
        dateModified: CONTENT_LAST_MODIFIED,
        speakable: {
          '@type': 'SpeakableSpecification',
          cssSelector: ['#seo-heading', '#seo-summary', '#faq-heading'],
        },
      },
      {
        '@type': 'ImageObject',
        '@id': ID.image,
        url: `${SITE_URL}${OG_IMAGE}`,
        contentUrl: `${SITE_URL}${OG_IMAGE}`,
        width: 1200,
        height: 630,
        caption: 'Hattrick Lineup Assistant - interactive football pitch lineup builder',
      },
      {
        '@type': 'WebApplication',
        '@id': ID.app,
        name: SITE_NAME,
        url: SITE_URL,
        applicationCategory: 'SportsApplication',
        applicationSubCategory: 'Football manager game companion tool',
        operatingSystem: 'Any (web browser)',
        browserRequirements: 'Requires JavaScript. Works in any modern browser.',
        description: SITE_LONG_DESCRIPTION,
        about: {
          '@type': 'VideoGame',
          name: 'Hattrick',
          url: 'https://www.hattrick.org',
          genre: 'Online football manager',
          gamePlatform: 'Web browser',
        },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'EUR',
          availability: 'https://schema.org/InStock',
        },
        featureList: [
          'Interactive pitch lineup builder with drag-and-drop and click-to-assign',
          `${FORMATION_NAMES.length} Hattrick formations: ${formations}`,
          'Tactic-aware Auto-Optimize that solves the global player-to-position assignment',
          'Best Formation comparator that ranks every formation for the current squad',
          'Real-time 7-sector ratings: Midfield, Left/Central/Right Defense, Left/Central/Right Attack',
          'Play style (defensive/neutral/offensive) and tactic modifiers (Counter-Attacks, AIM, AoW, Pressing, Long Shots, Play Creatively)',
          'Specialties synergy analyzer (Head, Quick, Technical, Powerful, Unpredictable, Regainer, Support)',
          'Poisson match predictor with possession, expected goals (xG) and win/draw/loss probabilities',
          'Squad audit with retention score and release candidates',
          'Training advisor with weekly skill-gain and weeks-to-target estimates',
          'Staff advisor with a 4-slot hiring plan',
          'CHPP XML, localized CSV and JSON player import',
          'BBCode lineup export for Hattrick forums',
          'Runs locally in the browser - no account, no server-side data storage',
          'Interface in English, Bosnian, German, French and Spanish',
        ],
        inLanguage: [...SUPPORTED_LANGUAGES],
        isAccessibleForFree: true,
        license: 'https://opensource.org/licenses/MIT',
        image: { '@id': ID.image },
        screenshot: { '@id': ID.image },
        author: { '@id': ID.person },
        creator: { '@id': ID.person },
        publisher: { '@id': ID.organization },
        sameAs: [REPO_URL],
      },
      {
        '@type': 'SoftwareSourceCode',
        name: `${SITE_NAME} source code`,
        codeRepository: REPO_URL,
        programmingLanguage: ['TypeScript', 'React', 'Next.js'],
        license: 'https://opensource.org/licenses/MIT',
        targetProduct: { '@id': ID.app },
        author: { '@id': ID.person },
      },
      {
        '@type': 'Person',
        '@id': ID.person,
        name: AUTHOR.name,
        url: AUTHOR.url,
        email: `mailto:${AUTHOR.email}`,
        address,
        worksFor: { '@id': ID.organization },
        sameAs: [AUTHOR.url, 'https://github.com/rberet'],
      },
      {
        '@type': 'Organization',
        '@id': ID.organization,
        name: PUBLISHER.name,
        url: PUBLISHER.url,
        email: `mailto:${AUTHOR.email}`,
        address,
        founder: { '@id': ID.person },
      },
      {
        '@type': 'FAQPage',
        '@id': ID.faq,
        isPartOf: { '@id': ID.webpage },
        inLanguage: 'en',
        mainEntity: FAQ.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
      {
        '@type': 'HowTo',
        '@id': ID.howto,
        name: 'How to build and optimize a Hattrick lineup and predict the match result',
        description:
          'Import your Hattrick squad, pick a formation, auto-optimize the starting XI, review the seven sector ratings and predict the match outcome.',
        totalTime: 'PT5M',
        tool: [{ '@type': 'HowToTool', name: 'Hattrick Lineup Assistant (web browser)' }],
        supply: [{ '@type': 'HowToSupply', name: 'CHPP XML, CSV or JSON export of your Hattrick players' }],
        step: [
          {
            '@type': 'HowToStep',
            position: 1,
            name: 'Import your squad',
            text: 'Click Import Players and upload a CHPP XML file, a CSV player export (Hattrick Organizer, Hattrick Youthclub or a localized Hattrick export) or paste JSON. You can also load the built-in sample squad.',
          },
          {
            '@type': 'HowToStep',
            position: 2,
            name: 'Create a lineup and choose a formation',
            text: `Create a lineup and pick one of the ${FORMATION_NAMES.length} supported formations (${formations}), or let Best Formation rank them for your squad.`,
          },
          {
            '@type': 'HowToStep',
            position: 3,
            name: 'Set tactic and play style, then Auto-Optimize',
            text: 'Choose the team tactic (Normal, Pressing, Counter-Attacks, Attack in the Middle, Attack on Wings, Play Creatively or Long Shots) and play style (defensive, neutral or offensive), then click Auto-Optimize to assign the strongest XI with individual orders.',
          },
          {
            '@type': 'HowToStep',
            position: 4,
            name: 'Review the 7 sector ratings and specialties',
            text: 'Check Midfield, Left/Central/Right Defense and Left/Central/Right Attack ratings plus the specialties synergy bar, and fine-tune positions or individual orders.',
          },
          {
            '@type': 'HowToStep',
            position: 5,
            name: 'Predict the match and share the lineup',
            text: 'Open the Match Predictor, enter the opponent ratings to get possession, expected goals and win/draw/loss probabilities, then copy the lineup as BBCode for the Hattrick forum.',
          },
        ],
      },
    ],
  };
}

/** Serialize JSON-LD safely (prevents `</script>` breakouts). */
function toJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(buildStructuredData()) }}
      />
      <HomeClient>
        <SeoContent />
      </HomeClient>
    </>
  );
}
