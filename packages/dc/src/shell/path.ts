"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

/** A dev preview renders screens at its own path; it names the real path the screen stands for. */
export const DcPreviewPath = React.createContext<string | null>(null);

/** The path the shell highlights: the preview's stand-in path, else the real one. */
export function useDcPath(): string {
  const real = usePathname();
  return React.useContext(DcPreviewPath) ?? real;
}
