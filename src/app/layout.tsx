import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import {
  AUTHOR,
  OG_IMAGE,
  PUBLISHER,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400"],
});

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
const bingVerification = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "G-ZJY6SP81MY";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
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
    "hattrick training advisor",
    "hattrick staff",
    "online football manager",
    "football manager tool",
    "soccer lineup builder",
    "lineup optimizer",
    "formation comparison",
    "free hattrick tool",
    "hattrick postava",
    "hattrick aufstellung",
    "hattrick composition",
    "hattrick alineación",
  ],
  authors: [
    { name: AUTHOR.name, url: AUTHOR.url },
    { name: PUBLISHER.name, url: PUBLISHER.url },
  ],
  creator: AUTHOR.name,
  publisher: PUBLISHER.name,
  applicationName: SITE_NAME,
  category: "sports",
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "Hattrick Lineup Assistant - interactive football pitch lineup builder",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
    creator: "@rberet",
  },
  // The UI language is switched client-side on a single URL, so there are no
  // per-language URLs to advertise with hreflang (alternates pointing at
  // ?lang= variants that serve identical English HTML would conflict with
  // the canonical). Only the canonical and the llms.txt hint are emitted.
  alternates: {
    canonical: "/",
    types: {
      "text/plain": [
        { url: "/llms.txt", title: "LLM summary" },
        { url: "/llms-full.txt", title: "LLM full reference" },
      ],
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
  ...(googleVerification || bingVerification
    ? {
        verification: {
          ...(googleVerification ? { google: googleVerification } : {}),
          ...(bingVerification ? { other: { "msvalidate.01": bingVerification } } : {}),
        },
      }
    : {}),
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
      <head>
        <script
          async
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted',functionality_storage:'denied',personalization_storage:'denied',security_storage:'granted'});gtag('set','ads_data_redaction',true);gtag('js',new Date());gtag('config','${GA_MEASUREMENT_ID}',{client_storage:'none',client_id:Math.floor(Math.random()*2147483647)+'.'+Math.floor(Date.now()/1000),anonymize_ip:true,allow_google_signals:false,allow_ad_personalization_signals:false});`,
          }}
        />
      </head>
      <body
        className={`${jetbrainsMono.variable} font-sans antialiased font-normal h-full bg-background text-foreground bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] dark:bg-[radial-gradient(#1f2937_1px,transparent_1px)]`}
      >
        {children}
      </body>
    </html>
  );
}
