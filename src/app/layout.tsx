import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { AppProviders } from "@/providers/app-providers";
import { WebChatWidget } from "@/components/support/WebChatWidget";

const geistSans = localFont({
  src: "./fonts/Geist-Variable.woff2",
  weight: "100 900",
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/GeistMono-Variable.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
  display: "swap",
});

const SITE_URL = "https://xpay.expert";
const APP_NAME = "XPay Expert";
const APP_DESCRIPTION =
  "XPay Expert is the global payments infrastructure platform for orchestration, multi-currency ledger, instant settlements, FX, treasury and risk. Accept cards, Pix, MB WAY, Apple Pay and Google Pay with one unified API.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "XPay Expert — Global Payments Infrastructure",
    template: "%s · XPay Expert",
  },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  generator: "Next.js",
  keywords: [
    "XPay",
    "XPay Expert",
    "payments",
    "payment API",
    "fintech",
    "payment gateway",
    "Pix",
    "MB WAY",
    "treasury",
    "FX",
    "foreign exchange",
    "risk management",
    "payment processing",
    "merchant account",
    "payment orchestration",
    "PCI DSS",
    "SOC 2",
  ],
  authors: [{ name: "XPay Expert", url: SITE_URL }],
  creator: "XPay Expert",
  publisher: "XPay Expert",
  category: "Finance",
  classification: "Financial Services / Global Payments Infrastructure",

  alternates: {
    canonical: SITE_URL,
    languages: {
      en: SITE_URL,
      "pt-BR": `${SITE_URL}/?lang=pt-BR`,
      fr: `${SITE_URL}/?lang=fr`,
      es: `${SITE_URL}/?lang=es`,
      "x-default": SITE_URL,
    },
  },

  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["pt_BR", "fr_FR", "es_ES"],
    url: SITE_URL,
    siteName: APP_NAME,
    title: "XPay Expert — Global Payments Infrastructure",
    description: APP_DESCRIPTION,
    images: [
      {
        url: "/xpay-logo.jpg",
        width: 1024,
        height: 1024,
        alt: "XPay Expert — Global Payments Infrastructure",
        type: "image/jpeg",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    site: "@xpayexpert",
    creator: "@xpayexpert",
    title: "XPay Expert — Global Payments Infrastructure",
    description: APP_DESCRIPTION,
    images: ["/xpay-logo.jpg"],
  },

  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },

  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/xpay-logo.jpg", type: "image/jpeg" },
    ],
    apple: [{ url: "/xpay-logo.jpg", type: "image/jpeg" }],
    shortcut: ["/favicon.svg"],
  },

  manifest: "/manifest.webmanifest",

  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: "default",
    startupImage: ["/xpay-logo.jpg"],
  },

  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },

  other: {
    "application-name": APP_NAME,
    "theme-color": "#ffffff",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
  colorScheme: "light dark",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "XPay Expert",
      url: SITE_URL,
      logo: `${SITE_URL}/xpay-logo.jpg`,
      description: APP_DESCRIPTION,
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#webapp`,
      name: APP_NAME,
      url: SITE_URL,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Web, iOS, Android",
      description: APP_DESCRIPTION,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "EUR",
      },
      featureList: [
        "Accept cards, Pix, MB WAY, Apple Pay, Google Pay and SEPA",
        "Multi-currency wallets (EUR, USD, BRL, GBP)",
        "FX & treasury management",
        "Real-time risk engine with chargeback protection",
        "Developer portal with API keys, webhooks and SDKs",
        "Commerce: stores, products, payment links, invoices, subscriptions",
        "Admin platform: merchant management, global transactions, system health",
      ],
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: APP_NAME,
      publisher: { "@id": `${SITE_URL}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <AppProviders>
          {children}
          <WebChatWidget />
        </AppProviders>
        <Toaster />
        <SonnerToaster position="bottom-right" richColors />
      </body>
    </html>
  );
}
