import localFont from "next/font/local";

/*
 * The design's two faces, self-hosted so no page asks Google for them at
 * build or run time. The files are subsets of the Google Fonts originals
 * (OFL, licences beside them): Latin + Latin Extended + general
 * punctuation, currency (₹) and arrows, every OpenType feature kept
 * (tabular figures for the counters). Re-made with fonttools:
 *
 *   pyftsubset <font>.ttf --unicodes=U+0000-00FF,U+0100-02FF,U+0304,U+0308,
 *     U+0329,U+1D00-1DBF,U+1E00-1EFF,U+2000-206F,U+20A0-20C0,U+2113,U+2122,
 *     U+2190-21FF,U+2212,U+2215,U+2C60-2C7F,U+A720-A7FF,U+FEFF,U+FFFD
 *     --layout-features='*' --flavor=woff2
 *
 * DM Sans is the variable font with both axes (wght 100–1000, opsz 9–40):
 * dc.css leaves optical sizing on "auto" (opsz = font size in px), as
 * Figma renders it (QUALITY_BAR_PIXEL §6).
 *
 * Put `dcFonts` on <html>: it defines --font-dm-sans and --font-plex-mono,
 * which dc.css reads. Both are preloaded.
 */
export const dmSans = localFont({
  src: "./DMSans-Variable.woff2",
  weight: "100 1000",
  style: "normal",
  variable: "--font-dm-sans",
  display: "swap",
  preload: true,
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

export const plexMono = localFont({
  src: [
    { path: "./IBMPlexMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "./IBMPlexMono-Medium.woff2", weight: "500", style: "normal" },
    { path: "./IBMPlexMono-SemiBold.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-plex-mono",
  display: "swap",
  preload: true,
  fallback: ["ui-monospace", "monospace"],
});

/** Class names that define both font variables; put them on <html>. */
export const dcFonts = `${dmSans.variable} ${plexMono.variable}`;
