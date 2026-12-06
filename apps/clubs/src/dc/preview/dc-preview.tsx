"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@moa/api";
import type { SessionUser } from "@moa/auth";

import { DcHome } from "../pages/home";
import { DcShell } from "../shell/dc-shell";
import { clubPulse, homeOverview, myClub, previewUser } from "./fixtures";

const SCREENS: Record<string, () => React.ReactNode> = {
  home: () => <DcHome />,
};

export function DcPreview({ screen }: { screen: string }) {
  const qc = useQueryClient();
  // Seeded once, before the first render reads the cache.
  React.useState(() => {
    const forever = { updatedAt: Date.now() + 3_600_000 };
    qc.setDefaultOptions({ queries: { staleTime: Infinity, retry: false, refetchInterval: false } });
    qc.setQueryData(["club-overview", 30], homeOverview, forever);
    qc.setQueryData([...qk.clubs.self(), "dashboard"], clubPulse, forever);
    qc.setQueryData(qk.clubs.self(), myClub, forever);
    return true;
  });
  // ?probe=1: list what sticks out past the window's right edge (layout debugging).
  React.useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("probe")) return;
    const t = setTimeout(() => {
      const out: string[] = [];
      document.querySelectorAll<HTMLElement>("body *").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.right > window.innerWidth + 1 && r.width > 0) out.push(`${el.tagName}.${String(el.className).slice(0, 90)} w=${Math.round(r.width)} r=${Math.round(r.right)}`);
      });
      document.body.setAttribute("data-probe", `vw=${window.innerWidth} || ` + (out.slice(0, 12).join(" || ") || "none"));
    }, 1500);
    return () => clearTimeout(t);
  }, []);
  const Screen = SCREENS[screen];
  if (!Screen) return <p style={{ padding: 24 }}>Unknown screen. Try: {Object.keys(SCREENS).join(", ")}</p>;
  return <DcShell user={previewUser as unknown as SessionUser}>{Screen()}</DcShell>;
}
