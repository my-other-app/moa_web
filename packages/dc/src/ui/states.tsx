"use client";

/** Page states (Figma F23): loading skeleton, something broke, no access. */

import * as React from "react";
import { RefreshCwIcon } from "lucide-react";
import { cn } from "@moa/ui";

import { DcButton } from "./primitives";

function Bone({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("block animate-pulse rounded-dc bg-dc-sunken", className)} />;
}

export function DcSkeletonPage() {
  return (
    <div className="flex flex-col gap-6" role="status" aria-label="Loading">
      <div className="flex flex-col gap-2">
        <Bone className="h-9 w-[min(420px,80%)]" />
        <Bone className="h-5 w-[min(560px,90%)]" />
      </div>
      <Bone className="h-[120px] w-full rounded-dc-3xl" />
      <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:gap-4 xl:grid-cols-[repeat(4,minmax(0,1fr))]">
        {[0, 1, 2, 3].map((i) => (
          <Bone key={i} className="h-[140px] rounded-dc-xl" />
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Bone className="h-[320px] rounded-dc-xl" />
        <Bone className="h-[320px] rounded-dc-xl" />
      </div>
    </div>
  );
}

function StateCard({ mark, tone = "neutral", title, body, actions, foot }: { mark: string; tone?: "bad" | "neutral"; title: string; body: React.ReactNode; actions?: React.ReactNode; foot?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-dc-xl border border-dc-line bg-dc-bg px-6 py-14 text-center" role={tone === "bad" ? "alert" : undefined}>
      <span aria-hidden="true" className={cn("dc-title-m mb-2 grid size-14 place-items-center rounded-full", tone === "bad" ? "bg-dc-bad-bg text-dc-bad-ink" : "bg-dc-sunken text-dc-ink")}>
        {mark}
      </span>
      <p className="dc-title-m text-dc-ink">{title}</p>
      <p className="dc-small max-w-[440px] text-dc-text">{body}</p>
      {actions ? <div className="mt-2 flex flex-wrap items-center justify-center gap-2">{actions}</div> : null}
      {foot ? <p className="dc-mono mt-1 text-[11px] text-dc-muted">{foot}</p> : null}
    </div>
  );
}

/** F23.4: the server failed. Says it isn't them and nothing was lost; Try again refetches. */
export function DcErrorState({ onRetry, code }: { onRetry?: () => void; code?: number | string }) {
  const [at] = React.useState(() => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false }));
  return (
    <StateCard
      mark="!"
      tone="bad"
      title="Something went wrong on our side"
      body="It’s not you. Your event, guests and tickets are safe — nothing was lost."
      actions={
        onRetry ? (
          <DcButton tone="accent" icon={RefreshCwIcon} onClick={onRetry}>
            Try again
          </DcButton>
        ) : null
      }
      foot={code ? `Error ${code} · ${at}` : at}
    />
  );
}

/** F23.5: the role doesn't reach this page. `who` names the roles that do ("owners"). */
export function DcNoAccess({ what, owner = "an owner", who }: { what: string; owner?: string; who?: string }) {
  return <StateCard mark="–" title={who ? `Only ${who} can see ${what}` : `You can’t open ${what}`} body={`Your role doesn’t include this. Ask ${owner} if you need it.`} />;
}
