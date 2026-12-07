import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans, Unbounded } from "next/font/google";
import { dcFonts } from "@moa/dc/fonts";

import { Providers } from "./providers";
import "./globals.css";

// Inter is the current dashboard's face, as in the admin app. The redesign
// (/v2, .dc) is DM Sans + IBM Plex Mono, self-hosted by @moa/dc: Plex's
// figures and eyebrows are mono, so a counter ticking from 168 to 169 never
// shifts its neighbours.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// The event games (Hero Cards, Scavenger Hunt) draw their cards and previews in the website's Neon Arcade type: Unbounded for headings, Plus Jakarta Sans for text.
const unbounded = Unbounded({ subsets: ["latin"], variable: "--font-unbounded", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: { default: "MyOtherApp Clubs", template: "%s · MyOtherApp Clubs" },
  description: "Run your club's events: tickets, the gate, the people, the money.",
  applicationName: "MyOtherApp Clubs",
  appleWebApp: { title: "Clubs", capable: true, statusBarStyle: "black-translucent" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f5f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e0d" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${dcFonts} ${unbounded.variable} ${jakarta.variable}`}>
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
