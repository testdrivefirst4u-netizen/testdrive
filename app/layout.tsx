import type React from 'react';
import type { Metadata, Viewport } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

// Body: Inter. Headings: Space Grotesk (wired as ont-heading in tailwind.config.ts).
const inter = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-heading',
  weight: ['500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'TestDriveFirst — New Cars, Bikes & EVs in India',
    template: '%s | TestDriveFirst',
  },
  description:
    "Compare on-road prices, specs and reviews for new cars, bikes and EVs in India. Book a free test drive, find dealers and calculate EMI.",
  metadataBase: new URL(SITE_URL),
  alternates: { types: { 'application/rss+xml': [{ url: '/feed.xml', title: 'TestDriveFirst — latest articles' }] } },
  keywords: [
    'new cars india',
    'buy cars online',
    'compare cars india',
    'car prices india',
    'bikes india',
    'electric vehicles india',
    'car dealers near me',
    'test drive booking',
    'emi calculator',
    'TestDriveFirst',
  ],
  verification: {
    google: 'vFDOzY1WkTooCOTiNBPjkjeR9TYX_ps_YXZFQos9g7o',
    // Bing Webmaster Tools meta-tag verification (optional; importing from Google Search Console also works)
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { other: { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
      : {}),
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: 'TestDriveFirst',
    images: [{ url: `${SITE_URL}/opengraph-image`, width: 1200, height: 630 }],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@testdrivefirst',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
};

export const viewport: Viewport = {
  themeColor: '#1d4ed8',
};

const orgJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'TestDriveFirst',
  url: SITE_URL,
  logo: `${SITE_URL}/images/logo.png`,
  description: 'TestDriveFirst is a Hyderabad-based site to compare prices and specs of new cars, bikes, electric and commercial vehicles in India, check on-road prices in Hyderabad and book test drives.',
  areaServed: { '@type': 'Country', name: 'India' },
  sameAs: ['https://www.facebook.com/broaddcast', 'https://www.instagram.com/broaddcast'],
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer service',
    availableLanguage: ['English', 'Hindi'],
  },
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'TestDriveFirst',
  url: SITE_URL,
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/cars?search={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang='en-IN' className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className='font-sans antialiased'>
        <script
          type='application/ld+json'
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([orgJsonLd, websiteJsonLd]).replace(/</g, '\\u003c'),
          }}
        />
        {children}
        <Toaster position='top-right' richColors />

        {/* <Script id="supportflow-config" strategy="afterInteractive">
          {`
          window.SupportFlowConfig = {
            apiKey: "sf_e76af2b2e8df4fad9e62e2057fdef870",
            baseUrl: "https://saasbot.evradar.in",
          };
        `}
        </Script>

        <Script
          src="https://saasbot.evradar.in/widget.js"
          strategy="afterInteractive"
        /> */}


        {/* Google Analytics */}
        <Script
          src='https://www.googletagmanager.com/gtag/js?id=G-9ERKYSBEYE'
          strategy='afterInteractive'
        />
        <Script id='google-analytics' strategy='afterInteractive'>
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-9ERKYSBEYE');
          `}
        </Script>
      </body>
    </html>
  );
}
