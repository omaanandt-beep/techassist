import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BackToTop } from "@/components/back-to-top";
import { RouteBreadcrumb } from "@/components/route-breadcrumb";
import { SpotlightTracker } from "@/components/spotlight-tracker";
import { withBase } from "@/lib/assets";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-display",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  preload: false,
});

const SITE_URL = "https://omaanandt-beep.github.io";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0A0B0E" },
    { media: "(prefers-color-scheme: light)", color: "#FAFAFA" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "TechAssist — Paste it here before you run it",
    template: "%s · TechAssist",
  },
  description:
    "Checks shell and PowerShell commands, protects AI coding agents via MCP, decodes Windows crashes, and generates dry-run fix bundles — runs locally.",
  icons: {
    icon: [
      { url: withBase("/favicon.svg"), type: "image/svg+xml" },
      { url: withBase("/favicon-32x32.png"), sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: withBase("/apple-touch-icon.png"), sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "TechAssist — Paste it here before you run it",
    description:
      "Checks shell and PowerShell commands, protects AI coding agents via MCP, decodes crashes, and runs locally with zero cloud LLM APIs.",
    url: `${SITE_URL}${withBase("/")}`,
    siteName: "TechAssist",
    type: "website",
    images: [
      {
        url: withBase("/og-image.png"),
        width: 1200,
        height: 630,
        alt: "TechAssist — Paste it here before you run it",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "TechAssist — Paste it here before you run it",
    description:
      "Checks shell and PowerShell commands, protects AI coding agents via MCP, and runs locally.",
    images: [withBase("/og-image.png")],
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('techassist-theme');var d=s?s==='dark':false;document.documentElement.classList.toggle('dark',d);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){document.documentElement.classList.remove('dark');document.documentElement.dataset.theme='light';}})();`;

const SOFTWARE_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "TechAssist",
  applicationCategory: "DeveloperApplication",
  operatingSystem: "Windows, Linux, macOS",
  softwareVersion: "0.4.2",
  license: "https://opensource.org/licenses/MIT",
  url: "https://omaanandt-beep.github.io/techassist/",
  downloadUrl: "https://pypi.org/project/techassist/",
  codeRepository: "https://github.com/omaanandt-beep/techassist",
  description:
    "Offline, rule-based command safety linter, stdio MCP server for AI coding agents, and local PC crash scanner. Never executes scanned commands.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
});

const GOATCOUNTER_DEFER_SCRIPT = `(function(){function l(){var s=document.createElement('script');s.async=true;s.dataset.goatcounter='https://techassist.goatcounter.com/count';s.src='https://gc.zgo.at/count.js';document.head.appendChild(s);}window.addEventListener('load',function(){if('requestIdleCallback' in window){requestIdleCallback(l,{timeout:4000});}else{setTimeout(l,2000);}},{once:true});})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: SOFTWARE_JSON_LD }}
        />
        <script dangerouslySetInnerHTML={{ __html: GOATCOUNTER_DEFER_SCRIPT }} />
      </head>
      <body className="min-h-screen overflow-x-clip bg-canvas font-sans text-ink antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-sm focus:border-2 focus:border-ink focus:bg-accent focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-accent-ink"
        >
          Skip to main content
        </a>
        <SpotlightTracker />
        <SiteHeader />
        <RouteBreadcrumb />
        <main id="main-content" className="min-h-[calc(100vh-9rem)] min-w-0">
          {children}
        </main>
        <SiteFooter />
        <BackToTop />
      </body>
    </html>
  );
}
