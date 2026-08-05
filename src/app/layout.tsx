import type { Metadata } from "next";
import { Inter, Geist, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

const geist = Geist({
  variable: "--font-geist-heading",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://hattrick-lineup.vercel.app"),
  title: "Hattrick Lineup Assistant",
  description: "Build optimal lineups for your Hattrick team with player data import and team rating calculations",
  keywords: [
    "hattrick",
    "lineup builder",
    "team manager",
    "football",
    "soccer simulator",
    "tactics",
    "hattrick assistant"
  ],
  authors: [{ name: "Hattrick Lineup Assistant" }],
  openGraph: {
    title: "Hattrick Lineup Assistant",
    description: "Build optimal lineups for your Hattrick team with player data import and team rating calculations",
    url: "https://hattrick-lineup.vercel.app",
    siteName: "Hattrick Lineup Assistant",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Hattrick Lineup Assistant preview",
      }
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Hattrick Lineup Assistant",
    description: "Build optimal lineups for your Hattrick team with player data import and team rating calculations",
    images: ["/og-image.png"],
  },
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${geist.variable} ${jetbrainsMono.variable} font-sans antialiased h-full bg-background text-foreground bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] dark:bg-[radial-gradient(#1f2937_1px,transparent_1px)]`}
      >
        {children}
      </body>
    </html>
  );
}
