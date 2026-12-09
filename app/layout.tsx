import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppChrome } from "@/components/AppChrome";
import { CmsBridge } from "@/components/CmsBridge";
import { JsonLd } from "@/components/JsonLd";
import { getSiteCopy } from "@/lib/catalog";
import { isCmsPreview } from "@/lib/cms";
import { toWaNumber } from "@/lib/orders";
import {
  SEO_DEFAULT_DESCRIPTION,
  SEO_KEYWORDS,
  absoluteAssetUrl,
  absoluteUrl,
  organizationJsonLd,
  websiteJsonLd,
} from "@/lib/seo";
import { BRAND_LOGO_SRC, BRAND_NAME } from "@/lib/brand";
import { siteUrl } from "@/lib/siteUrl";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${BRAND_NAME} | CoQ10 & Men's Vitality Supplements Nigeria`,
    template: `%s | ${BRAND_NAME}`,
  },
  description: SEO_DEFAULT_DESCRIPTION,
  applicationName: BRAND_NAME,
  keywords: SEO_KEYWORDS,
  authors: [{ name: BRAND_NAME, url: absoluteUrl("/") }],
  creator: BRAND_NAME,
  publisher: BRAND_NAME,
  category: "shopping",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: absoluteUrl("/"),
    siteName: BRAND_NAME,
    title: `${BRAND_NAME} | CoQ10 & Men's Vitality Supplements Nigeria`,
    description: SEO_DEFAULT_DESCRIPTION,
    images: [
      {
        url: absoluteAssetUrl(BRAND_LOGO_SRC),
        width: 1200,
        height: 630,
        alt: `${BRAND_NAME} logo`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND_NAME} | CoQ10 & Men's Vitality`,
    description: SEO_DEFAULT_DESCRIPTION,
    images: [absoluteAssetUrl(BRAND_LOGO_SRC)],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [{ url: "/icon", type: "image/png" }],
    apple: [{ url: "/apple-icon", type: "image/png" }],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [copy, cms] = await Promise.all([getSiteCopy(), isCmsPreview()]);
  return (
    <html
      lang="en-NG"
      data-cms-root={cms ? "1" : undefined}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col">
        <JsonLd
          data={organizationJsonLd({
            phone: copy.phone,
            email: copy.email,
            address: copy.address,
          })}
        />
        <JsonLd data={websiteJsonLd()} />
        {cms ? <CmsBridge /> : null}
        <AppChrome
          floatingBar={copy.floatingBar}
          promoLink={copy.promoLink}
          promoOffer={copy.promoOffer}
          promoCta={copy.promoCta}
          phone={copy.phone}
          waNumber={toWaNumber(copy.phone)}
          hours={copy.hours}
          cms={cms}
        >
          {children}
        </AppChrome>
      </body>
    </html>
  );
}
