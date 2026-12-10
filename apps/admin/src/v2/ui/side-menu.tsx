"use client";

/**
 * Figma "Settings Menu Item" (S4, TS1): a 220-wide column of 38-tall rows,
 * 12px sides, radius 10, 2 apart; the open one on accent-soft in ink 13/500,
 * the rest 13/400 in --dc-text. Wraps into a row of chips under lg.
 */
import { cn } from "@moa/ui";

export function SideMenu<K extends string>({ label, items, value, onPick }: { label: string; items: readonly { key: K; label: string }[]; value: K; onPick: (k: K) => void }) {
  return (
    <nav aria-label={label} className="flex w-full flex-row flex-wrap gap-0.5 lg:w-[220px] lg:shrink-0 lg:flex-col">
      {items.map((s) => {
        const on = s.key === value;
        return (
          <button
            key={s.key}
            type="button"
            aria-current={on ? "page" : undefined}
            onClick={() => onPick(s.key)}
            className={cn(
              "h-[38px] rounded-[10px] px-3 text-left text-[13px] leading-[18px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-link",
              on ? "bg-dc-accent-soft font-medium text-dc-ink" : "text-dc-text hover:bg-dc-sunken hover:text-dc-ink"
            )}
          >
            {s.label}
          </button>
        );
      })}
    </nav>
  );
}
