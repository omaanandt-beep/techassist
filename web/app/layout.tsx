import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { withBase } from "@/lib/assets";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const SITE_URL = "https://omaanandt-beep.github.io";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "TechAssist — Paste it here before you run it",
    template: "%s · TechAssist",
  },
  description:
    "Checks shell and PowerShell commands, decodes Windows crashes and developer errors, and generates dry-run fix bundles with rollback — runs locally.",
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
      "Checks shell and PowerShell commands, decodes crashes, and generates dry-run fix bundles. Runs locally with zero cloud LLM APIs.",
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
      "Checks shell and PowerShell commands, decodes crashes, and runs locally.",
    images: [withBase("/og-image.png")],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-canvas font-sans text-[var(--text)] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-canvas"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content" className="min-h-[calc(100vh-9rem)]">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
