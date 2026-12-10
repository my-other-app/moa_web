/**
 * The admin's doors (Figma A0.1–A0.5): one column centred on --dc-sunken,
 * 20 apart: the mark ("M" on lime-soft, 24) and "MyOtherApp Admin", a 420
 * card (32 padding, radius 16, 16 between its parts), and the line under it.
 */
import type * as React from "react";
import Link from "next/link";
import { cn } from "@moa/ui";

export function AuthCard({ title, body, children, className }: { title: string; body?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <main className="dc flex min-h-dvh flex-col items-center justify-center gap-5 !bg-dc-sunken px-4 py-10 text-dc-ink">
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="dc-caption grid size-6 place-items-center rounded-dc-lg border-[1.5px] border-dc-bg bg-dc-accent-soft text-dc-ink">
          M
        </span>
        <span className="dc-body-medium text-dc-ink">MyOtherApp Admin</span>
      </div>
      <div className={cn("flex w-full max-w-[420px] flex-col gap-4 rounded-2xl border border-dc-line bg-dc-bg p-6 sm:p-8", className)}>
        <h1 className="dc-title-m text-dc-ink">{title}</h1>
        {body ? <p className="dc-body text-dc-text">{body}</p> : null}
        {children}
      </div>
      <p className="dc-caption text-center text-dc-muted">Admin access only · everything you do here is logged</p>
    </main>
  );
}

/** The quiet link at the card's foot ("Forgot password or lost your phone? Get back in"). */
export function AuthLink({ href, onClick, children }: { href?: string; onClick?: () => void; children: React.ReactNode }) {
  const cls = "dc-small w-full text-left text-dc-text underline-offset-2 hover:text-dc-ink hover:underline focus-visible:outline-2 focus-visible:outline-dc-link";
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  );
}

/** A refusal or a caution inside the card. */
export function AuthNotice({ tone = "bad", children }: { tone?: "bad" | "warn"; children: React.ReactNode }) {
  return (
    <p role="alert" className={cn("dc-small rounded-dc-img border px-3 py-2", tone === "bad" ? "border-dc-bad-line bg-dc-bad-bg text-dc-bad-ink" : "border-dc-warn-line bg-dc-warn-bg text-dc-warn-ink")}>
      {children}
    </p>
  );
}
