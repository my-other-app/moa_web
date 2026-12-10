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

/* ── Text fit ─────────────────────────────────────────────────────────── */

/*
 * Figma sizes a hugging text box to its text width rounded UP to a whole px
 * (measured 11 Dec over 80 chip / tag / button labels across the admin
 * frames: Figma − Chrome is always 0..1px). Chrome hugs the exact fraction,
 * so a chip came out up to 1px narrower per text run, and a row of chips
 * drifted 3–5px by its fourth chip. DcFit gives a text run Figma's width:
 * min-width = ceil(used width). Every fit in one commit is batched into one
 * read pass (one layout) before paint; fonts arriving later re-fit once.
 */
const fitQueue = new Set<HTMLElement>();
let fitFontsHooked = false;
function flushFits() {
  const els = [...fitQueue].filter((el) => el.isConnected);
  fitQueue.clear();
  for (const el of els) el.style.minWidth = "";
  // getComputedStyle's width is the used width, untouched by transforms (dialogs scale in).
  const widths = els.map((el) => parseFloat(getComputedStyle(el).width));
  els.forEach((el, i) => {
    const w = widths[i] ?? 0;
    if (w > 0 && Math.ceil(w) > w) el.style.minWidth = `${Math.ceil(w)}px`;
  });
}
function queueFit(el: HTMLElement) {
  if (!fitQueue.size) queueMicrotask(flushFits);
  fitQueue.add(el);
  if (!fitFontsHooked && document.fonts && document.fonts.status !== "loaded") {
    fitFontsHooked = true;
    void document.fonts.ready.then(() => {
      document.querySelectorAll<HTMLElement>("[data-dc-fit]").forEach((e) => fitQueue.add(e));
      flushFits();
    });
  }
}

/** A text run at Figma's hug width (its width rounded up to a whole px). */
export function DcFit({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  // Plain text re-fits when it changes; anything else re-fits on every render.
  const key = typeof children === "string" || typeof children === "number" ? String(children) : {};
  React.useLayoutEffect(() => {
    if (ref.current) queueFit(ref.current);
  }, [key]);
  return (
    <span ref={ref} data-dc-fit="" className={cn("shrink-0", className)}>
      {children}
    </span>
  );
}

/** Wraps plain text children in DcFit; anything else is left as given. */
function fit(children: React.ReactNode) {
  return typeof children === "string" || typeof children === "number" ? <DcFit>{children}</DcFit> : children;
}

/* ── App Button ───────────────────────────────────────────────────────── */

/*
 * Figma's App Button has Primary (lime, 1px --border-primary, one per view),
 * outlined (secondary) and ghost. "dark" has no Figma twin: it is kept for
 * the confirm dialogs that use it today, pending their per-screen check.
 */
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
    "dc-press inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-dc-img border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-link disabled:pointer-events-none disabled:opacity-50",
    TONES[tone],
    SIZES[size],
    className
  );
  const inner = (
    <>
      {Icon ? <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" /> : null}
      {fit(children)}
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
        "dc-press relative grid size-9 shrink-0 place-items-center rounded-dc-img text-dc-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-link",
        tone === "outline" && "border border-dc-line bg-dc-bg hover:border-dc-line-hover",
        tone === "sunken" && "border border-dc-line bg-dc-sunken hover:border-dc-line-hover",
        tone === "plain" && "hover:bg-dc-sunken",
        className
      )}
      {...rest}
    >
      <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      {badge ? <span aria-hidden="true" className="absolute top-1 left-6 size-2 rounded-full border-2 border-dc-sunken bg-dc-live" /> : null}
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
        <span aria-hidden="true" className="dc-live-dot size-1.5 rounded-full bg-dc-live" />
        Live
      </span>
    );
  }
  if (stage === "Cancelled") {
    return <span className={cn("dc-caption inline-flex items-center rounded-dc-xs border border-dc-bad-line bg-dc-bad-bg px-2 py-1 text-dc-bad-ink", className)}>Cancelled</span>;
  }
  if (stage === "Upcoming") {
    // Figma Status Badge (159:11997): link-soft fill, the teal link-text word.
    return <span className={cn("dc-caption inline-flex items-center rounded-dc-xs bg-dc-link-soft px-2 py-1 text-dc-link", className)}>Upcoming</span>;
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
  info: { box: "border-dc-link-blue bg-dc-link-soft text-dc-save-ink", dot: "bg-dc-link-blue" },
  bad: { box: "border-dc-bad-line bg-dc-bad-bg text-dc-bad-ink", dot: "bg-dc-live" },
  neutral: { box: "border-dc-line bg-dc-sunken text-dc-text", dot: "bg-dc-muted" },
  brand: { box: "border-dc-accent-line bg-dc-accent-soft text-dc-ink", dot: "bg-dc-accent-line" },
};

/**
 * Status of a row or item (Figma App Tag 202:828): a 28px pill (1px tone
 * border, 4/10/4/8 padding, 13/18 medium, 6px dot). Figma has one size, so
 * `size` is kept only so callers compile: "sm" draws the same tag.
 */
export function DcTag({ tone, children, dot = true, className }: { tone: TagTone; children: React.ReactNode; dot?: boolean; size?: "md" | "sm"; className?: string }) {
  return (
    <span className={cn("dc-small-medium inline-flex h-7 shrink-0 items-center gap-1.5 rounded-dc-full border py-1 pr-2.5 pl-2 whitespace-nowrap", TAG[tone].box, className)}>
      {dot ? <span aria-hidden="true" className={cn("size-1.5 rounded-full", TAG[tone].dot)} /> : null}
      {fit(children)}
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

export function DcPanelHeader({ eyebrow, meta, action, href, onAction, className }: { eyebrow: string; meta?: React.ReactNode; action?: string; href?: string; onAction?: () => void; className?: string }) {
  return (
    <header className={cn("flex min-h-[50px] items-center gap-3 border-b border-dc-line px-5 py-4", className)}>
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

/** Admin draws every KPI as Figma's Stat card (104 tall, eyebrow label): its shell sets this. */
export const DcKpiCompact = React.createContext(false);

export function DcKpiCard({ label, value, caption, href, compact }: { label: string; value: React.ReactNode; caption?: React.ReactNode; href?: string; compact?: boolean }) {
  const compactByApp = React.useContext(DcKpiCompact);
  if (compact ?? compactByApp) return <DcStatCard label={label} value={value} caption={caption} href={href} />;
  const body = (
    <>
      {/* Figma KPI Card (159:11978): the label row is as tall as what it holds: 28 with the link (card 148, D1), 18 without (card 138, F1.2). */}
      <div className={cn("flex w-full items-center gap-2", href ? "h-7" : "h-[18px]")}>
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

const BAR = { data: "bg-dc-chart", muted: "bg-dc-chart-muted", good: "bg-dc-good", info: "bg-dc-info", warn: "bg-dc-warn", bad: "bg-dc-live" } as const;
export type DataBarTone = keyof typeof BAR;

/**
 * Figma "Data Bar" (409:81929): an 8px track (radius 4) with a rounded fill.
 * Tones: data = chart teal (the default for every count/progress), muted =
 * sold out / ended, warn = full. `track="muted"` is Figma's "Data on muted"
 * (the chart-muted track the delivery strip uses); `thin` is its 6px form.
 */
export function DcDataBar({ share, tone = "data", track = "sunken", thin, className }: { share: number; tone?: DataBarTone; track?: "sunken" | "muted"; thin?: boolean; className?: string }) {
  const pct = Math.max(0, Math.min(1, share)) * 100;
  return (
    <span className={cn("relative block overflow-hidden rounded-dc-sm", thin ? "h-1.5" : "h-2", track === "muted" ? "bg-dc-chart-muted" : "bg-dc-sunken", className)} role="presentation">
      <span className={cn("dc-bar absolute inset-y-0 left-0 rounded-dc-sm", BAR[tone])} style={{ width: `${pct}%` }} />
    </span>
  );
}

export function DcFunnelStep({ step, count, share, fill, tone }: { step: string; count: string; share: string; fill: number; tone?: DataBarTone }) {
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
