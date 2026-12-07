/**
 * Figma frame → /dc-preview state → capture size, for the admin redesign
 * (P7). File HWxdE3fIrxxKkVdZvjIqLF, admin pages. One row per frame; the dark
 * twin shares the preview. Heights are the desktop default (900) until each
 * screen's pixel check reads the frame's own height from Figma: update the
 * row then, before writing its baseline.
 */
export interface DcFrame {
  name: string;
  preview: string;
  width: number;
  height: number;
  light: string;
  dark?: string;
  /** A tap before the capture (RS4: the phone menu). */
  open?: "menu";
}

export const ADMIN_FRAMES: DcFrame[] = [
  { name: "sec1-my-security", preview: "sec1", width: 1440, height: 900, light: "726:23729", dark: "728:24009" },
  { name: "a0-1-sign-in", preview: "a0-1", width: 1440, height: 900, light: "713:12057", dark: "713:13173" },
  { name: "a0-2-code", preview: "a0-2", width: 1440, height: 900, light: "713:12092", dark: "713:13187" },
  { name: "a0-3-setup-2fa", preview: "a0-3", width: 1440, height: 900, light: "713:12119", dark: "713:13210" },
  { name: "a0-4-accept-invite", preview: "a0-4", width: 1440, height: 900, light: "713:12153", dark: "713:13236" },
  { name: "a0-5-get-back-in", preview: "a0-5", width: 1440, height: 900, light: "713:12183", dark: "713:13249" },
  { name: "x1-support", preview: "x1", width: 1440, height: 900, light: "711:11835" },
  { name: "x2-section-error", preview: "sec1-error", width: 1440, height: 900, light: "711:12307" },
  { name: "rs1-1280", preview: "shell", width: 1280, height: 900, light: "727:22839" },
  { name: "rs2-1024-rail", preview: "shell", width: 1024, height: 900, light: "727:22909" },
  { name: "rs3-390", preview: "shell", width: 390, height: 844, light: "727:23169" },
  { name: "rs4-390-menu", preview: "shell", width: 390, height: 844, light: "727:23251", open: "menu" },
];

/** The instant every preview is drawn at, so "3 hours ago" is the same on every run. */
export const FROZEN_NOW = new Date("2026-12-12T10:15:00+05:30");
