"use client";

/**
 * A0.2's six digit boxes: 56 high, 8 apart, each a --dc-field-line edge
 * (radius 10); the box being typed in gets the 2px lime edge. One real
 * input per box so typing, deleting, arrows and pasting all work; a paste
 * of the whole code fills every box.
 */

import * as React from "react";
import { cn } from "@moa/ui";

export const CODE_LENGTH = 6;

/** Digits only, at most six (exported for tests). */
export function digitsOf(text: string): string {
  return text.replace(/\D/g, "").slice(0, CODE_LENGTH);
}

export function CodeBoxes({ value, onChange, disabled, autoFocus, label = "6-digit code" }: { value: string; onChange: (v: string) => void; disabled?: boolean; autoFocus?: boolean; label?: string }) {
  const refs = React.useRef<(HTMLInputElement | null)[]>([]);
  const [focus, setFocus] = React.useState<number | null>(null);
  const focusBox = (i: number) => refs.current[Math.max(0, Math.min(CODE_LENGTH - 1, i))]?.focus();

  React.useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  function put(i: number, text: string) {
    const d = digitsOf(text);
    if (!d) return;
    const chars = value.padEnd(CODE_LENGTH, " ").split("");
    for (let k = 0; k < d.length && i + k < CODE_LENGTH; k++) chars[i + k] = d[k]!;
    onChange(chars.join("").replace(/\s+$/, ""));
    focusBox(i + d.length);
  }

  return (
    <div role="group" aria-label={label} className="flex w-full gap-2">
      {Array.from({ length: CODE_LENGTH }, (_, i) => {
        const ch = value[i]?.trim() ?? "";
        return (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            aria-label={`Digit ${i + 1}`}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={CODE_LENGTH}
            value={ch}
            disabled={disabled}
            onFocus={(e) => {
              setFocus(i);
              e.currentTarget.select();
            }}
            onBlur={() => setFocus((f) => (f === i ? null : f))}
            onChange={(e) => put(i, e.target.value)}
            onPaste={(e) => {
              e.preventDefault();
              put(0, e.clipboardData.getData("text"));
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace") {
                e.preventDefault();
                const chars = value.padEnd(CODE_LENGTH, " ").split("");
                const at = chars[i]?.trim() ? i : i - 1;
                if (at < 0) return;
                chars[at] = " ";
                onChange(chars.join("").replace(/\s+$/, ""));
                focusBox(at);
              } else if (e.key === "ArrowLeft") focusBox(i - 1);
              else if (e.key === "ArrowRight") focusBox(i + 1);
            }}
            className={cn(
              "h-14 min-w-0 flex-1 rounded-[10px] bg-dc-bg text-center text-[16px] leading-[22px] font-semibold text-dc-ink outline-none disabled:opacity-55",
              focus === i ? "border-2 border-dc-accent-line" : "border border-dc-field-line"
            )}
          />
        );
      })}
    </div>
  );
}
