import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400"],
});

const SITE_URL = "https://hattrick-lineup.vercel.app";
const SITE_NAME = "Hattrick Lineup Assistant";
const SITE_DESCRIPTION =
  "Free Hattrick lineup builder with auto-optimize, real-time team ratings, match predictions and squad audit. Import players via CHPP XML, CSV or JSON, compare formations and export BBCode lineups.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Hattrick Lineup Assistant | Lineup Builder, Ratings & Match Predictor",
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "hattrick",
    "hattrick lineup",
    "hattrick lineup builder",
    "hattrick assistant",
    "hattrick tool",
    "hattrick tools",
    "hattrick match predictor",
    "hattrick match prediction",
    "hattrick ratings",
    "hattrick team ratings",
    "hattrick formations",
    "hattrick tactics",
    "hattrick optimizer",
    "hattrick auto lineup",
    "hattrick squad audit",
    "hattrick release candidates",
    "hattrick chpp",
    "hattrick chpp xml",
    "hattrick csv import",
    "hattrick organizer",
    "hattrick youthclub",
    "hattrick bbcode lineup",
    "hattrick midfield rating",
    "hattrick expected goals",
    "online football manager",
    "online soccer manager",
    "football manager tool",
    "soccer lineup builder",
    "football tactics board",
    "lineup optimizer",
    "match simulator",
    "4-4-2",
    "3-5-2",
    "4-3-3",
    "5-3-2",
    "formation comparison",
    "free hattrick tool",
    "hattrick lineupe",
    "hattrick aufstellung",
    "hattrick composition",
    "hattrick alineación",
  ],
  authors: [
    { name: "Adi Glibanović - Redberet", url: "https://rberet.com" },
    { name: "Ariona RB", url: "https://ariona.tech" },
  ],
  creator: "Adi Glibanović - Redberet",
  publisher: "Ariona RB",
  applicationName: SITE_NAME,
  category: "sports",
  openGraph: {
    title: "Hattrick Lineup Assistant | Lineup Builder, Ratings & Match Predictor",
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Hattrick Lineup Assistant preview",
      },
    ],
    locale: "en_US",
    alternateLocale: ["bs_BA", "de_DE", "es_ES", "fr_FR"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Hattrick Lineup Assistant | Lineup Builder, Ratings & Match Predictor",
    description: SITE_DESCRIPTION,
    images: ["/og-image.png"],
    creator: "@rberet",
  },
  alternates: {
    canonical: SITE_URL,
    languages: {
      en: `${SITE_URL}/?lang=en`,
      bs: `${SITE_URL}/?lang=bs`,
      de: `${SITE_URL}/?lang=de`,
      es: `${SITE_URL}/?lang=es`,
      fr: `${SITE_URL}/?lang=fr`,
      'x-default': SITE_URL,
    },
    types: {
      'text/plain': `${SITE_URL}/llms.txt`,
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  other: {
    'llms-txt': `${SITE_URL}/llms.txt`,
    'ai-crawler-friendly': 'true',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body
        className={`${jetbrainsMono.variable} font-sans antialiased font-normal h-full bg-background text-foreground bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] dark:bg-[radial-gradient(#1f2937_1px,transparent_1px)]`}
      >
        {children}
      </body>
    </html>
  );
}
