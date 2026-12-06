"use client";

/** Page states (Figma F23): loading skeleton, something broke, no access. */

import * as React from "react";
import { LockIcon, RefreshCwIcon, ServerCrashIcon } from "lucide-react";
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

function StateCard({ icon: Icon, title, body, action }: { icon: typeof LockIcon; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="mx-auto mt-10 flex max-w-[520px] flex-col items-start gap-3 rounded-dc-xl border border-dc-line bg-dc-bg p-6">
      <span className="grid size-10 place-items-center rounded-dc-img bg-dc-sunken text-dc-ink">
        <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <p className="dc-title-m text-dc-ink">{title}</p>
      <p className="dc-body text-dc-text">{body}</p>
      {action}
    </div>
  );
}

export function DcErrorState({ onRetry }: { onRetry?: () => void }) {
  return (
    <StateCard
      icon={ServerCrashIcon}
      title="Something broke on our side"
      body="Nothing you did. Your data is safe — try again in a moment."
      action={
        onRetry ? (
          <DcButton icon={RefreshCwIcon} onClick={onRetry}>
            Try again
          </DcButton>
        ) : null
      }
    />
  );
}

export function DcNoAccess({ what, owner = "an owner" }: { what: string; owner?: string }) {
  return <StateCard icon={LockIcon} title={`You can’t open ${what}`} body={`Your role doesn’t include this. Ask ${owner} if you need it.`} />;
}
