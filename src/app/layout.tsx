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
const APP_NAME = "XPay.Expert";
const APP_DESCRIPTION =
  "Observe transações, configure o checkout e acompanhe o ciclo dos pagamentos com a infraestrutura XPay.Expert.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "XPay.Expert — Global Payment Infrastructure",
    template: "%s · XPay.Expert",
  },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  generator: "Next.js",
  keywords: [
    "XPay",
    "XPay.Expert",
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
  ],
  authors: [{ name: "XPay.Expert", url: SITE_URL }],
  creator: "XPay.Expert",
  publisher: "XPay.Expert",
  category: "Finance",
  classification: "Financial Services / Global Payment Infrastructure",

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
    title: "XPay.Expert — Global Payment Infrastructure",
    description: APP_DESCRIPTION,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "XPay.Expert — Global Payment Infrastructure",
        type: "image/png",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    site: "@xpayexpert",
    creator: "@xpayexpert",
    title: "XPay.Expert — Global Payment Infrastructure",
    description: APP_DESCRIPTION,
    images: ["/og-image.png"],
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
      { url: "/favicon-32.png", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", type: "image/png" }],
    shortcut: ["/favicon.svg"],
  },

  manifest: "/manifest.webmanifest",

  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: "default",

  },

  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },

  other: {
    "application-name": APP_NAME,

  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#080c09" },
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
      name: "XPay.Expert",
      url: SITE_URL,
      logo: `${SITE_URL}/icon-512.png`,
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
      featureList: [
        "Checkout sessions",
        "Store management",
        "Payment monitoring",
        "Developer documentation and webhooks",
      ],
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: APP_NAME,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt" suppressHydrationWarning>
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
