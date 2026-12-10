"use client";

import * as React from "react";

/**
 * O24 (owner, 9 Dec): Figma's captions and its bars can't all follow from one
 * set of numbers ("+23 this week" beside bars that add up to far more), so
 * the /dc-preview fixtures carry Figma's caption numbers here, apart from the
 * chart data. Only DcPreview provides values; live pages get `{}` and derive
 * every number from real data.
 */
export type PreviewFigures = {
  week?: number;
  today?: number;
  pace?: number;
  /** F1.1's "4 of 7 done" beside three Done rows. */
  stepsDone?: number;
  /** O27/O29: Figma's event-menu counts by label ("Guest list" 182, "Review queue" 41), apart from the event's own data. */
  menu?: Record<string, number>;
  /** O29: F3.2's "12 of 41" beside two decided rows: [position, of]. */
  oneOf?: [number, number];
  /** O24 precedent: F9.5's "46%" answered beside "121 of 288". */
  answeredPct?: number;
  /** F9.5's "survey closed 23 Dec" (3 days after the event; the real window is 7, so a Figma slip). */
  surveyClosed?: string;
};

export const PreviewFiguresContext = React.createContext<PreviewFigures>({});

export const usePreviewFigures = () => React.useContext(PreviewFiguresContext);
