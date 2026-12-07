"use client";

/**
 * F23.3: the browser lost its connection. What's on screen is what loaded
 * last; nothing can save until the connection is back. Retry now refetches
 * every query on the page.
 */

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";

import { DcButton } from "../ui/primitives";

function useOnline() {
  return React.useSyncExternalStore(
    (on) => {
      window.addEventListener("online", on);
      window.addEventListener("offline", on);
      return () => {
        window.removeEventListener("online", on);
        window.removeEventListener("offline", on);
      };
    },
    () => navigator.onLine,
    () => true
  );
}

export function DcOfflineBanner() {
  const online = useOnline();
  const qc = useQueryClient();
  const [since, setSince] = React.useState<string | null>(null);
  React.useEffect(() => {
    const off = () => setSince(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false }));
    window.addEventListener("offline", off);
    return () => window.removeEventListener("offline", off);
  }, []);
  if (online) return null;
  return (
    <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-dc-lg border border-dc-warn-line bg-dc-warn-bg px-4 py-3">
      <span className="flex min-w-0 flex-1 basis-[260px] flex-col">
        <span className="dc-small-medium text-dc-ink">You’re offline{since ? ` — showing what loaded before ${since}` : ""}</span>
        <span className="dc-caption text-dc-text">Changes can’t be saved until you’re back. Door mode keeps scanning offline and sends check-ins when it reconnects.</span>
      </span>
      <DcButton size="sm" onClick={() => void qc.refetchQueries({ type: "active" })}>
        Retry now
      </DcButton>
    </div>
  );
}
