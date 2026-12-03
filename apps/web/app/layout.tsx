import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Analytics } from "@/components/analytics";
import { SITE } from "@/lib/site";
import "./globals.css";

// Self-hosted (OFL): Geist Mono for display/labels, Manrope for body. See app/fonts/*-LICENSE.txt.
const mono = localFont({ src: "./fonts/GeistMono-Variable.woff2", variable: "--font-mono-display", weight: "100 900", display: "swap" });
const body = localFont({ src: "./fonts/Manrope-Variable.woff2", variable: "--font-body", weight: "200 800", display: "swap" });

// Positioning copy (ARCHITECTURE §1). Kept here rather than in lib/site.ts so marketing copy and
// content generation can change independently.
const TITLE = `${SITE.name}: the operating system your consumer brand runs on`;
const DESCRIPTION =
  "Open-source operating system for consumer brands. Each department is a team of AI agents; you approve anything that matters and the rest runs on its own. Start with a free brand kit. MIT licensed.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: TITLE, template: `%s · ${SITE.name}` },
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", siteName: SITE.name },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = { themeColor: "#00774b", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${mono.variable} ${body.variable}`}>
      <body className="min-h-dvh flex flex-col">
        <Analytics />
        {children}
      </body>
    </html>
  );
}
