"use client";

/**
 * Motion helpers (Figma M0–M8) for what CSS alone can't know: which rows
 * just arrived (M7), and a copy button whose label says "Copied ✓" for
 * 1.2 s. The movement itself is in dc.css, on the motion tokens.
 */

import * as React from "react";
import { CheckIcon } from "lucide-react";
import { toast } from "@moa/ui";

import { DcButton } from "./primitives";

/**
 * The ids that weren't there on the previous list (M7 "new registration
 * arrives"). The first list marks nothing: only rows that turn up while
 * someone is looking slide in. A new `view` (another page, filter or
 * search) starts over, so paging never looks like arrivals.
 */
export function useArrived(ids: readonly (string | number)[], view: string): ReadonlySet<string> {
  const seen = React.useRef<Set<string> | null>(null);
  const lastView = React.useRef(view);
  const [fresh, setFresh] = React.useState<ReadonlySet<string>>(() => new Set());
  const key = ids.join(",");
  React.useEffect(() => {
    const list = key ? key.split(",") : [];
    if (seen.current === null || lastView.current !== view) {
      seen.current = new Set(list);
      lastView.current = view;
      setFresh(new Set());
      return;
    }
    const prev = seen.current;
    const next = new Set(list.filter((id) => !prev.has(id)));
    seen.current = new Set(list);
    setFresh(next);
  }, [key, view]);
  return fresh;
}

/** Copy, then the label becomes "Copied ✓" for 1.2 s (cross-fades, fast). */
export function DcCopyButton({ text, what, size = "sm", tone = "secondary", label = "Copy" }: { text: string; what: string; size?: "sm" | "md"; tone?: "secondary" | "ghost"; label?: string }) {
  const [done, setDone] = React.useState(false);
  React.useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 1200);
    return () => window.clearTimeout(t);
  }, [done]);
  return (
    <DcButton
      size={size}
      tone={tone}
      onClick={() =>
        void navigator.clipboard.writeText(text).then(
          () => setDone(true),
          () => toast.error(`Couldn’t copy the ${what.toLowerCase()}`)
        )
      }
    >
      <span key={String(done)} className="dc-swap inline-flex items-center gap-1">
        {done ? (
          <>
            Copied <CheckIcon className="size-3.5" aria-hidden="true" />
          </>
        ) : (
          label
        )}
      </span>
    </DcButton>
  );
}
