"use client";

/**
 * The redesign's building blocks, one per Figma component ("Club Dashboard —
 * Redesign"): App Button, App Icon Button, App Select, App Avatar, Status
 * Badge, KPI Card, Panel + Panel Header, Data Bar, Funnel Step, Callout.
 * Sizes, radii and type follow the components' own values; colour is always
 * a dc-* token so dark mode comes for free.
 */

import * as React from "react";
import Link from "next/link";
import { ArrowUpRightIcon, CheckCircle2Icon, ChevronDownIcon, type LucideIcon } from "lucide-react";
import { cn } from "@moa/ui";

/* ── App Button ───────────────────────────────────────────────────────── */

type ButtonTone = "secondary" | "accent" | "ghost" | "dark";
type ButtonSize = "md" | "sm";

const TONES: Record<ButtonTone, string> = {
  secondary: "bg-dc-bg border-dc-line text-dc-ink hover:border-dc-line-hover hover:bg-dc-subtle",
  accent: "bg-dc-accent border-dc-accent-line text-dc-on-accent hover:brightness-[0.97]",
  ghost: "border-transparent bg-transparent text-dc-ink hover:bg-dc-sunken",
  dark: "bg-dc-ink border-dc-ink text-dc-bg hover:opacity-90",
};
const SIZES: Record<ButtonSize, string> = {
  md: "h-9 px-3.5 gap-2 dc-body-medium",
  sm: "h-8 px-3 gap-2 dc-small-medium",
};

type ButtonBase = { tone?: ButtonTone; size?: ButtonSize; icon?: LucideIcon; className?: string; children?: React.ReactNode };

export function DcButton({
  tone = "secondary",
  size = "md",
  icon: Icon,
  className,
  children,
  href,
  ...rest
}: ButtonBase & ({ href: string } | ({ href?: undefined } & React.ButtonHTMLAttributes<HTMLButtonElement>))) {
  const cls = cn(
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-dc-img border transition-[background-color,border-color,filter,opacity] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-link disabled:pointer-events-none disabled:opacity-50",
    TONES[tone],
    SIZES[size],
    className
  );
  const inner = (
    <>
      {Icon ? <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" /> : null}
      {children}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}>
      {inner}
    </button>
  );
}

/* ── App Icon Button ──────────────────────────────────────────────────── */

export const DcIconButton = React.forwardRef<
  HTMLButtonElement,
  { icon: LucideIcon; label: string; tone?: "outline" | "plain" | "sunken"; badge?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>
>(function DcIconButton({ icon: Icon, label, tone = "outline", badge, className, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      className={cn(
        "relative grid size-9 shrink-0 place-items-center rounded-dc-img text-dc-ink transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-link",
        tone === "outline" && "border border-dc-line bg-dc-bg hover:border-dc-line-hover",
        tone === "sunken" && "border border-dc-line bg-dc-sunken hover:border-dc-line-hover",
        tone === "plain" && "hover:bg-dc-sunken",
        className
      )}
      {...rest}
    >
      <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      {badge ? <span aria-hidden="true" className="absolute top-1 left-6 size-2 rounded-full bg-dc-live ring-2 ring-dc-bg" /> : null}
    </button>
  );
});

/* ── App Select ───────────────────────────────────────────────────────── */

export function DcSelect<T extends string | number>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <label className={cn("relative inline-flex h-9 w-[180px] shrink-0 items-center rounded-dc-img border border-dc-line bg-dc-bg hover:border-dc-line-hover", className)}>
      <span className="sr-only">{label}</span>
      <select
        value={String(value)}
        onChange={(e) => {
          const hit = options.find((o) => String(o.value) === e.target.value);
          if (hit) onChange(hit.value);
        }}
        className="dc-body size-full cursor-pointer appearance-none bg-transparent pr-9 pl-3 text-dc-ink outline-none"
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-3 size-4 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
    </label>
  );
}

/* ── App Avatar ───────────────────────────────────────────────────────── */

export function DcAvatar({ text, size = 32, className }: { text: string; size?: 24 | 32 | 36; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid shrink-0 place-items-center rounded-full border-dc-bg bg-dc-accent-soft text-dc-ink",
        size === 24 ? "dc-caption size-6 border-[1.5px]" : size === 36 ? "dc-small-medium size-9 border-2" : "dc-small-medium size-8 border-2",
        className
      )}
    >
      {text}
    </span>
  );
}

/* ── Status Badge ─────────────────────────────────────────────────────── */

export type EventStage = "Draft" | "Published" | "Upcoming" | "Live" | "Closed" | "Cancelled" | "Test";

/** Event stage label (Figma Status Badge): Live and Cancelled in the bad tone, Upcoming in the info tone, the rest neutral. */
export function DcStatusBadge({ stage, className }: { stage: EventStage; className?: string }) {
  if (stage === "Live") {
    return (
      <span className={cn("dc-caption inline-flex items-center gap-1.5 rounded-dc-xs bg-dc-bad-bg px-2 py-1 text-dc-bad-ink", className)}>
        <span aria-hidden="true" className="size-1.5 animate-pulse rounded-full bg-dc-live" />
        Live
      </span>
    );
  }
  if (stage === "Cancelled") {
    return <span className={cn("dc-caption inline-flex items-center rounded-dc-xs border border-dc-bad-line bg-dc-bad-bg px-2 py-1 text-dc-bad-ink", className)}>Cancelled</span>;
  }
  if (stage === "Upcoming") {
    return <span className={cn("dc-caption inline-flex items-center rounded-dc-xs bg-dc-link-soft px-2 py-1 text-dc-info-ink", className)}>Upcoming</span>;
  }
  if (stage === "Test") {
    return <span className={cn("dc-eyebrow inline-flex items-center px-1 py-1 text-dc-muted", className)}>Hidden</span>;
  }
  return <span className={cn("dc-caption inline-flex items-center rounded-dc-xs border border-dc-line bg-dc-sunken px-2 py-1 text-dc-ink", className)}>{stage}</span>;
}

/* ── App Tag ──────────────────────────────────────────────────────────── */

export type TagTone = "good" | "warn" | "info" | "bad" | "neutral" | "brand";

const TAG: Record<TagTone, { box: string; dot: string }> = {
  good: { box: "border-dc-good-line bg-dc-good-bg text-dc-good-ink", dot: "bg-dc-good" },
  warn: { box: "border-dc-warn-line bg-dc-warn-bg text-dc-warn-ink", dot: "bg-dc-warn" },
  info: { box: "border-dc-info bg-dc-link-soft text-dc-info-ink", dot: "bg-dc-info" },
  bad: { box: "border-dc-bad-line bg-dc-bad-bg text-dc-bad-ink", dot: "bg-dc-live" },
  neutral: { box: "border-dc-line bg-dc-sunken text-dc-text", dot: "bg-dc-muted" },
  brand: { box: "border-dc-accent-line bg-dc-accent-soft text-dc-ink", dot: "bg-dc-accent-line" },
};

/** Status of a row or item (Figma App Tag): a pill with a dot; the word always carries the meaning. */
export function DcTag({ tone, children, dot = true, size = "md", className }: { tone: TagTone; children: React.ReactNode; dot?: boolean; size?: "md" | "sm"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border whitespace-nowrap",
        size === "md" ? "dc-small-medium py-1 pr-2.5 pl-2" : "dc-caption py-0.5 pr-2 pl-1.5 font-medium",
        TAG[tone].box,
        className
      )}
    >
      {dot ? <span aria-hidden="true" className={cn("size-1.5 rounded-full", TAG[tone].dot)} /> : null}
      {children}
    </span>
  );
}

/* ── Panel + Panel Header ─────────────────────────────────────────────── */

export function DcPanel({ className, children, ...rest }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn("flex flex-col overflow-hidden rounded-dc-xl border border-dc-line bg-dc-bg", className)} {...rest}>
      {children}
    </section>
  );
}

export function DcPanelHeader({ eyebrow, meta, action, href, onAction }: { eyebrow: string; meta?: React.ReactNode; action?: string; href?: string; onAction?: () => void }) {
  return (
    <header className="flex min-h-[50px] items-center gap-3 border-b border-dc-line px-5 py-4">
      <h2 className="dc-eyebrow min-w-0 flex-1 text-dc-muted">{eyebrow}</h2>
      {meta ? <span className="dc-small hidden whitespace-nowrap text-dc-muted sm:inline">{meta}</span> : null}
      {action && href ? (
        <Link href={href} className="dc-small-medium whitespace-nowrap text-dc-link hover:underline">
          {action}
        </Link>
      ) : action && onAction ? (
        <button type="button" onClick={onAction} className="dc-small-medium whitespace-nowrap text-dc-link hover:underline">
          {action}
        </button>
      ) : null}
    </header>
  );
}

/* ── KPI Card ─────────────────────────────────────────────────────────── */

export function DcKpiCard({ label, value, caption, href, compact }: { label: string; value: React.ReactNode; caption?: React.ReactNode; href?: string; compact?: boolean }) {
  if (compact) return <DcStatCard label={label} value={value} caption={caption} href={href} />;
  const body = (
    <>
      {/* The label row stays 18px tall; the 28px link overhangs it, so cards with and without one line up. */}
      <div className="flex h-[18px] w-full items-center gap-2">
        <span className="dc-small-medium min-w-0 flex-1 text-dc-text">{label}</span>
        {href ? (
          <span className="grid size-7 shrink-0 place-items-center rounded-dc-modal border border-dc-line text-dc-ink transition-colors group-hover:border-dc-line-hover group-hover:bg-dc-sunken">
            <ArrowUpRightIcon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <span className="dc-metric-xl max-sm:text-[30px] max-sm:leading-9 whitespace-nowrap text-dc-ink">{value}</span>
      {caption ? <span className="dc-small w-full text-dc-muted">{caption}</span> : null}
    </>
  );
  const cls = "group flex min-w-0 flex-1 flex-col items-start gap-2 rounded-dc-xl border border-dc-line bg-dc-bg p-4 transition-colors sm:p-5";
  return href ? (
    <Link href={href} className={cn(cls, "hover:border-dc-line-hover")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/**
 * The smaller figure card the Setup and Promotion frames use (F7.2, F32.2):
 * a mono caps label, a 24px value that may be a word, a caption under it.
 */
function DcStatCard({ label, value, caption, href }: { label: string; value: React.ReactNode; caption?: React.ReactNode; href?: string }) {
  const body = (
    <>
      <span className="dc-eyebrow text-dc-muted">{label}</span>
      <span className="dc-title-l w-full truncate text-dc-ink tabular-nums">{value}</span>
      {caption ? <span className="dc-caption w-full text-dc-text">{caption}</span> : null}
    </>
  );
  const cls = "flex min-w-0 flex-1 flex-col items-start gap-1.5 rounded-dc-xl border border-dc-line bg-dc-bg px-5 py-4";
  return href ? (
    <Link href={href} className={cn(cls, "transition-colors hover:border-dc-line-hover")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* ── Data Bar + Funnel Step ───────────────────────────────────────────── */

const BAR = { data: "bg-dc-chart", good: "bg-dc-good", info: "bg-dc-info", warn: "bg-dc-warn", bad: "bg-dc-live" } as const;

export function DcDataBar({ share, tone = "data", className }: { share: number; tone?: keyof typeof BAR; className?: string }) {
  const pct = Math.max(0, Math.min(1, share)) * 100;
  return (
    <span className={cn("relative block h-2 overflow-hidden rounded-dc-sm bg-dc-sunken", className)} role="presentation">
      <span className={cn("absolute inset-y-0 left-0 rounded-dc-sm", BAR[tone])} style={{ width: `${pct}%` }} />
    </span>
  );
}

export function DcFunnelStep({ step, count, share, fill, tone }: { step: string; count: string; share: string; fill: number; tone?: "data" | "good" }) {
  return (
    <div className="grid grid-cols-[96px_1fr_64px] items-center gap-x-3.5 gap-y-1 sm:grid-cols-[104px_200px_64px_1fr]">
      <span className="dc-body text-dc-text">{step}</span>
      <DcDataBar share={fill} tone={tone} />
      <span className="dc-metric-m text-right text-dc-ink">{count}</span>
      <span className="dc-small col-span-3 text-dc-muted sm:col-span-1">{share}</span>
    </div>
  );
}

/* ── Callout ("All clear" / needs attention) ──────────────────────────── */

export function DcAllClear({ title = "All clear", body = "Nothing is waiting on you." }: { title?: string; body?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-dc-modal border border-dc-good-line bg-dc-good-bg px-5 py-3.5">
      <CheckCircle2Icon className="size-5 shrink-0 text-dc-good" strokeWidth={1.75} aria-hidden="true" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="dc-body-medium text-dc-good-ink">{title}</span>
        <span className="dc-small text-dc-text">{body}</span>
      </div>
    </div>
  );
}

/* ── Eyebrow / page header ────────────────────────────────────────────── */

export function DcEyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("dc-eyebrow text-dc-muted", className)}>{children}</p>;
}

export function DcPageHeader({ title, subtitle, actions }: { title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <h1 className="text-[24px] leading-[30px] font-semibold tracking-[-0.3px] text-dc-ink sm:text-[30px] sm:leading-9">{title}</h1>
        {subtitle ? <p className="dc-body text-dc-text">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  );
}
