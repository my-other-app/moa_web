/**
 * Figma "Page Header" (409:76283) as the admin draws it: Title L 22/28
 * semibold (−0.11 px), the subtitle 13/18 in --dc-text, 4 apart, 50 high;
 * up to two actions at the right (secondary left, primary right).
 */
import type * as React from "react";

export function AdminPageHeader({ title, subtitle, actions }: { title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex min-h-[50px] flex-col gap-3 sm:flex-row sm:items-center sm:gap-2">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.11px] text-dc-ink">{title}</h1>
        {subtitle ? <p className="dc-small truncate text-dc-text">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
