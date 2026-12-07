/**
 * The frame widths the design is drawn at, and where the shell changes
 * (the same numbers as tokens.json "breakpoint" and Tailwind's sm/lg/xl):
 *   < 640   phone: no floating cards, page on --dc-subtle, 16px margins (RS3, F25.1)
 *   ≥ 640   the card frame; the sidebar is a drawer behind the menu button
 *   ≥ 1024  the sidebar is the 76px rail; the event menu sits beside the page (RS2)
 *   ≥ 1280  the full 264px sidebar, folded inside an event (F1.3)
 *   1440    the desktop frames
 */
export const DC_BREAKPOINTS = { phone: 640, tablet: 1024, desktop: 1280, design: 1440 } as const;

/** Media queries for useMedia(). */
export const DC_MEDIA = {
  phone: `(max-width: ${DC_BREAKPOINTS.phone - 0.02}px)`,
  tablet: `(min-width: ${DC_BREAKPOINTS.tablet}px)`,
  desktop: `(min-width: ${DC_BREAKPOINTS.desktop}px)`,
} as const;
