import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@/components/analytics";
import { CursorFX } from "@/components/cursor-fx";
import { SITE } from "@/lib/site";
import "./globals.css";

// Self-hosted (OFL): Instrument Serif for headlines, Manrope for body, Geist Mono for labels. See app/fonts/*-LICENSE.txt.
const mono = localFont({ src: "./fonts/GeistMono-Variable.woff2", variable: "--font-mono-display", weight: "100 900", display: "swap" });
const body = localFont({ src: "./fonts/Manrope-Variable.woff2", variable: "--font-body", weight: "200 800", display: "swap" });
const serif = localFont({
  src: [
    { path: "./fonts/InstrumentSerif-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/InstrumentSerif-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} — ${SITE.tagline}`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  openGraph: { title: `${SITE.name} — ${SITE.tagline}`, description: SITE.description, type: "website", siteName: SITE.name },
  twitter: { card: "summary_large_image", title: `${SITE.name} — ${SITE.tagline}`, description: SITE.description },
};

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${mono.variable} ${body.variable} ${serif.variable}`}>
      <body className="min-h-dvh flex flex-col">
        <Analytics />
        <CursorFX />
        {children}
      </body>
    </html>
  );
}
