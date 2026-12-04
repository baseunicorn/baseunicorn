import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import { Analytics } from "@/components/analytics";
import { SITE } from "@/lib/site";
import "./globals.css";

// Self-hosted (OFL): Geist Mono for display/labels, Manrope for body. See app/fonts/*-LICENSE.txt.
const mono = localFont({ src: "./fonts/GeistMono-Variable.woff2", variable: "--font-mono-display", weight: "100 900", display: "swap" });
// Site v3 (docs/launch/DESIGN.md): Inter with its optical-size axis for everything (OFL, self-hosted by next/font).
const body = Inter({ subsets: ["latin"], variable: "--font-body", axes: ["opsz"], display: "swap" });

// Positioning copy (IDEA.md promise). Kept here rather than in lib/site.ts so marketing copy and
// content generation can change independently.
const TITLE = `${SITE.name}: keep your tools, we run the work between them`;
const DESCRIPTION =
  "For Indian D2C brands on Shopify, Shiprocket, Razorpay, Zoho and Meta. BaseUnicorn does the daily work between your tools (COD risk, failed deliveries, payouts, true profit) and asks before anything that matters. Open source.";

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
    <html lang="en" className={`${mono.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        {/* Marks JS as available before first paint, so scroll reveals only hide content when they can show it again. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="min-h-dvh flex flex-col">
        <noscript><style>{"[data-reveal]{opacity:1!important;transform:none!important}"}</style></noscript>
        <Analytics />
        {children}
      </body>
    </html>
  );
}
