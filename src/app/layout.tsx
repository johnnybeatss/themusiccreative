import type { Metadata } from "next";
import { Covered_By_Your_Grace, Special_Gothic, Special_Gothic_Condensed_One } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import PointerLight from "@/components/PointerLight";

const condensed = Special_Gothic_Condensed_One({ subsets: ["latin"], adjustFontFallback: false, weight: "400", variable: "--font-condensed" });
const gothic = Special_Gothic({ subsets: ["latin"], adjustFontFallback: false, variable: "--font-gothic" });
const marker = Covered_By_Your_Grace({ subsets: ["latin"], weight: "400", variable: "--font-marker" });

const SITE_URL = "https://themusiccreative.org";
const SITE_TITLE = "The Music Creative @ FIU";
const SITE_DESCRIPTION =
  "A student-led community for producers, artists, DJs, songwriters, and music industry pros at FIU.";
const INSTAGRAM_URL = "https://instagram.com/themusiccreativefiu";
const PANTHER_CONNECT_URL =
  "https://fiu.campuslabs.com/engage/organization/themusiccreative";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s · ${SITE_TITLE}`,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_TITLE,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

// Helps Google recognize "The Music Creative @ FIU" as a distinct entity
// (not just a page) and connects it to the accounts that already exist —
// Instagram and the official FIU Panther Connect listing.
const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_TITLE,
  url: SITE_URL,
  logo: `${SITE_URL}/logo-rebrand.png`,
  description: SITE_DESCRIPTION,
  sameAs: [INSTAGRAM_URL, PANTHER_CONNECT_URL],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${condensed.variable} ${gothic.variable} ${marker.variable}`}>
      <body className="flex min-h-screen flex-col overflow-x-clip bg-navy-950 font-sans text-ivory antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <a
          href="#content"
          className="key key-ivory sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100]"
        >
          Skip to content
        </a>
        <Nav />
        {/* Full width on purpose: pages run footage edge to edge and use .wrap
            for the content column. */}
        <main id="content" className="relative flex-1">
          {children}
        </main>
        <Footer />
        <PointerLight />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
