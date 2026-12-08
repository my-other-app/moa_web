"use client";

import * as React from "react";

/**
 * O24 (owner, 9 Dec): Figma's captions and its bars can't all follow from one
 * set of numbers ("+23 this week" beside bars that add up to far more), so
 * the /dc-preview fixtures carry Figma's caption numbers here, apart from the
 * chart data. Only DcPreview provides values; live pages get `{}` and derive
 * every number from real data.
 */
export type PreviewFigures = { week?: number; today?: number; pace?: number; /** F1.1's "4 of 7 done" beside three Done rows. */ stepsDone?: number };

export const PreviewFiguresContext = React.createContext<PreviewFigures>({});

export const usePreviewFigures = () => React.useContext(PreviewFiguresContext);
